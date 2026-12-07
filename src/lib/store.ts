"use client";
// Demo-mode data store (localStorage). The Supabase adapter will implement the same actions.
import { useSyncExternalStore } from "react";
import { ANNOUNCEMENTS, CHAPTERS, CIRCLES, EVENTS, MEMBERS, PARTNERS } from "./seed";
import { applyCheckin, certificateCode } from "./engine";
import type { Announcement, Chapter, Circle, EventItem, Partner, Profile, Registration } from "./types";
import {
  DEFAULT_VAULT_MIN, DEMERITS_SEED, LOGS_SEED, MAX_ACTIVE_CLAIMS, RATINGS_SEED, TASKS_SEED, TEAM_SEED,
  activeClaims, scoreFor, vaultAccess,
  type Demerit, type Invite, type LogEntry, type Rating, type Task, type TeamEntry, type VaultDoc, type VaultKind,
} from "./team";

export interface SpeakRecord {
  code: string;
  member_id: string;
  topic: string;
  level: string;
  fluency: number;
  relevance: number;
  at: string; // ISO 8601
}

export interface ApplicationRecord {
  id: string;
  kind: string;
  name: string;
  email: string;
  city: string;
  message: string;
  status: "new" | "reviewed";
  at: string; // ISO 8601
}

export interface State {
  v: number;
  speaks: SpeakRecord[];
  applications: ApplicationRecord[];
  team: TeamEntry[];
  tasks: Task[];
  invites: Invite[];
  ratings: Rating[];
  demerits: Demerit[];
  logs: LogEntry[];
  vault: VaultDoc[];
  vaultMin: number;
  meId: string | null;
  profiles: Profile[];
  chapters: Chapter[];
  events: EventItem[];
  registrations: Registration[];
  circles: Circle[];
  partners: Partner[];
  announcements: Announcement[];
}

const KEY = "interactup-demo-v1";

const initial = (): State => ({
  v: 1, meId: null, speaks: [], applications: [],
  team: TEAM_SEED, tasks: TASKS_SEED, invites: [], ratings: RATINGS_SEED, demerits: DEMERITS_SEED, logs: LOGS_SEED, vault: [], vaultMin: DEFAULT_VAULT_MIN,
  profiles: MEMBERS, chapters: CHAPTERS, events: EVENTS,
  registrations: [
    { event_id: "e-7", member_id: "m-2", status: "attended", certificate_code: certificateCode("e-7", "m-2") },
    { event_id: "e-7", member_id: "m-3", status: "attended", certificate_code: certificateCode("e-7", "m-3") },
  ],
  circles: CIRCLES, partners: PARTNERS, announcements: ANNOUNCEMENTS,
});

let state: State = initial();
let hydrated = false;
const listeners = new Set<() => void>();

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) { const parsed = JSON.parse(raw) as State; if (parsed.v === 1) state = { ...initial(), ...parsed }; }
  } catch { /* corrupt storage: fall back to seed */ }
}

function commit(next: State) {
  state = next;
  try { window.localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  listeners.forEach((l) => l());
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => listeners.delete(cb); };
const serverSnapshot = initial();

export function useStore(): State {
  return useSyncExternalStore(
    subscribe,
    () => { hydrate(); return state; },
    () => serverSnapshot,
  );
}

// Stable "current time" per page load: 0 during prerender, real time on the client.
const clientNow = typeof window === "undefined" ? 0 : Date.now();
const noopSubscribe = () => () => {};
export function useNow(): number {
  return useSyncExternalStore(noopSubscribe, () => clientNow, () => 0);
}

export const selectMe = (s: State): Profile | null => s.profiles.find((p) => p.id === s.meId) ?? null;

const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 9)}`;

export const actions = {
  signIn(meId: string) { commit({ ...state, meId }); },
  signOut() { commit({ ...state, meId: null }); },

  signUp(input: { full_name: string; city: string; interests: string[]; goals: string[]; chapter_id: string | null }): string {
    const id = uid("m");
    const handle = input.full_name.toLowerCase().replace(/[^a-z0-9]+/g, "") + id.slice(-3);
    const me: Profile = {
      id, handle, role: "member", headline: "New member", xp: 20, streak: 0, best_streak: 0, last_checkin: null, ...input,
    };
    commit({ ...state, profiles: [...state.profiles, me], meId: id });
    return id;
  },

  checkIn(): { gained: number; alreadyDone: boolean } {
    const me = selectMe(state);
    if (!me) return { gained: 0, alreadyDone: true };
    const r = applyCheckin(me);
    if (!r.alreadyDone) commit({ ...state, profiles: state.profiles.map((p) => (p.id === me.id ? r.profile : p)) });
    return { gained: r.gained, alreadyDone: r.alreadyDone };
  },

  register(eventId: string): "ok" | "full" | "dup" | "auth" {
    const me = selectMe(state);
    if (!me) return "auth";
    const ev = state.events.find((e) => e.id === eventId);
    if (!ev) return "auth";
    const mine = state.registrations.find((r) => r.event_id === eventId && r.member_id === me.id && r.status !== "cancelled");
    if (mine) return "dup";
    const taken = state.registrations.filter((r) => r.event_id === eventId && r.status !== "cancelled").length;
    if (ev.capacity !== null && taken >= ev.capacity) return "full";
    commit({ ...state, registrations: [...state.registrations, { event_id: eventId, member_id: me.id, status: "registered", certificate_code: null }] });
    return "ok";
  },

  cancelRegistration(eventId: string) {
    const me = selectMe(state);
    if (!me) return;
    commit({ ...state, registrations: state.registrations.map((r) => (r.event_id === eventId && r.member_id === me.id ? { ...r, status: "cancelled" as const } : r)) });
  },

  /** Admin marks attendance: awards XP and issues a verifiable certificate code. */
  markAttended(eventId: string, memberId: string) {
    const ev = state.events.find((e) => e.id === eventId);
    const reg = state.registrations.find((r) => r.event_id === eventId && r.member_id === memberId);
    if (!ev || !reg || reg.status === "attended") return;
    commit({
      ...state,
      registrations: state.registrations.map((r) => (r === reg ? { ...r, status: "attended" as const, certificate_code: certificateCode(eventId, memberId) } : r)),
      profiles: state.profiles.map((p) => (p.id === memberId ? { ...p, xp: p.xp + ev.xp_reward } : p)),
    });
  },

  joinCircle(circleId: string): "ok" | "full" | "auth" {
    const me = selectMe(state);
    if (!me) return "auth";
    const c = state.circles.find((x) => x.id === circleId);
    if (!c) return "auth";
    if (c.member_ids.includes(me.id)) return "ok";
    if (c.member_ids.length >= c.max_size) return "full";
    commit({ ...state, circles: state.circles.map((x) => (x.id === circleId ? { ...x, member_ids: [...x.member_ids, me.id] } : x)) });
    return "ok";
  },

  leaveCircle(circleId: string) {
    const me = selectMe(state);
    if (!me) return;
    commit({ ...state, circles: state.circles.map((x) => (x.id === circleId ? { ...x, member_ids: x.member_ids.filter((i) => i !== me.id) } : x)) });
  },

  submitPartnerLead(input: Pick<Partner, "name" | "industry" | "contact_name" | "contact_email" | "message">) {
    commit({ ...state, partners: [...state.partners, { ...input, id: uid("p"), tier: "community", status: "lead" }] });
  },

  applyChapter(input: Pick<Chapter, "name" | "college" | "city" | "state">) {
    commit({ ...state, chapters: [...state.chapters, { ...input, id: uid("ch"), status: "pending" }] });
  },

  /** A signed-in member picks their home chapter. Only active chapters can be joined. */
  joinChapter(chapterId: string): boolean {
    const me = selectMe(state);
    const ch = state.chapters.find((c) => c.id === chapterId);
    if (!me || !ch || ch.status !== "active") return false;
    commit({ ...state, profiles: state.profiles.map((p) => (p.id === me.id ? { ...p, chapter_id: chapterId } : p)) });
    return true;
  },

  approveChapter(id: string) {
    commit({ ...state, chapters: state.chapters.map((c) => (c.id === id ? { ...c, status: "active" as const } : c)) });
  },

  createEvent(ev: Omit<EventItem, "id" | "sponsor_id" | "chapter_id">) {
    commit({ ...state, events: [...state.events, { ...ev, id: uid("e"), sponsor_id: null, chapter_id: null }] });
  },

  postAnnouncement(title: string, body: string, pinned = false) {
    commit({ ...state, announcements: [{ id: uid("a"), title, body, pinned, created_at: new Date().toISOString() }, ...state.announcements] });
  },

  /** Speak Booth result: awards XP and stores a verifiable certificate record. Returns the certificate code. */
  recordSpeak(input: { topic: string; level: string; fluency: number; relevance: number }): string | null {
    const me = selectMe(state);
    if (!me) return null;
    const at = new Date().toISOString();
    const code = certificateCode(`speak:${input.topic}:${at}`, me.id);
    const xp = 25 + Math.round((input.fluency + input.relevance) / 20);
    commit({
      ...state,
      speaks: [...state.speaks, { code, member_id: me.id, at, ...input }],
      profiles: state.profiles.map((p) => (p.id === me.id ? { ...p, xp: p.xp + xp } : p)),
    });
    return code;
  },

  /** Unified applications hub: one inbox for every programme application. */
  submitApplication(input: Pick<ApplicationRecord, "kind" | "name" | "email" | "city" | "message">) {
    commit({ ...state, applications: [{ ...input, id: uid("ap"), status: "new", at: new Date().toISOString() }, ...state.applications] });
  },

  reviewApplication(id: string) {
    commit({ ...state, applications: state.applications.map((a) => (a.id === id ? { ...a, status: "reviewed" as const } : a)) });
  },

  // ---- Team portal. Authorization is enforced here, mirroring the RLS rules planned for Supabase. ----
  addToTeam(memberId: string, title: string): boolean {
    const me = selectMe(state);
    if (me?.role !== "admin" || state.team.some((t) => t.member_id === memberId) || !state.profiles.some((p) => p.id === memberId)) return false;
    commit({ ...state, team: [...state.team, { member_id: memberId, title, tenure: "2025-26", joined: new Date().toISOString() }] });
    return true;
  },

  createTask(input: { title: string; detail: string; points: number }): boolean {
    const me = selectMe(state);
    if (me?.role !== "admin" || input.points < 1 || input.points > 100) return false;
    commit({ ...state, tasks: [...state.tasks, { ...input, id: uid("t"), status: "open", claimed_by: null, team_ids: [], note: "", review: "" }] });
    return true;
  },

  claimTask(taskId: string): "ok" | "limit" | "taken" | "auth" {
    const me = selectMe(state);
    if (!me || !state.team.some((t) => t.member_id === me.id)) return "auth";
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task || task.status !== "open") return "taken";
    if (activeClaims(state.tasks, me.id) >= MAX_ACTIVE_CLAIMS) return "limit";
    commit({ ...state, tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, status: "claimed" as const, claimed_by: me.id, team_ids: [me.id], review: "" } : t)) });
    return "ok";
  },

  submitTask(taskId: string, note: string): boolean {
    const me = selectMe(state);
    const task = state.tasks.find((t) => t.id === taskId);
    if (!me || !task || task.claimed_by !== me.id || task.status !== "claimed" || note.trim().length < 5) return false;
    commit({ ...state, tasks: state.tasks.map((t) => (t.id === taskId ? { ...t, status: "submitted" as const, note: note.trim() } : t)) });
    return true;
  },

  /** Admin approves (points shared by the whole task team) or sends back with feedback. */
  reviewTask(taskId: string, approve: boolean, feedback = ""): boolean {
    const me = selectMe(state);
    const task = state.tasks.find((t) => t.id === taskId);
    if (me?.role !== "admin" || !task || task.status !== "submitted") return false;
    commit({ ...state, tasks: state.tasks.map((t) => (t.id === taskId ? (approve ? { ...t, status: "done" as const } : { ...t, status: "claimed" as const, review: feedback.trim() || "Please revise and resubmit." }) : t)) });
    return true;
  },

  inviteTeammate(taskId: string, toId: string): boolean {
    const me = selectMe(state);
    const task = state.tasks.find((t) => t.id === taskId);
    if (!me || !task || task.claimed_by !== me.id || task.status !== "claimed" || toId === me.id) return false;
    if (!state.team.some((t) => t.member_id === toId) || task.team_ids.includes(toId)) return false;
    if (state.invites.some((i) => i.task_id === taskId && i.to === toId && i.status === "pending")) return false;
    commit({ ...state, invites: [...state.invites, { id: uid("iv"), task_id: taskId, from: me.id, to: toId, status: "pending" }] });
    return true;
  },

  respondInvite(inviteId: string, accept: boolean): "ok" | "limit" | "gone" {
    const me = selectMe(state);
    const inv = state.invites.find((i) => i.id === inviteId);
    if (!me || !inv || inv.to !== me.id || inv.status !== "pending") return "gone";
    const task = state.tasks.find((t) => t.id === inv.task_id);
    if (accept && (!task || task.status !== "claimed")) return "gone";
    if (accept && activeClaims(state.tasks, me.id) >= MAX_ACTIVE_CLAIMS) return "limit";
    commit({
      ...state,
      invites: state.invites.map((i) => (i.id === inviteId ? { ...i, status: accept ? ("accepted" as const) : ("declined" as const) } : i)),
      tasks: accept ? state.tasks.map((t) => (t.id === inv.task_id ? { ...t, team_ids: [...t.team_ids, me.id] } : t)) : state.tasks,
    });
    return "ok";
  },

  rateMember(input: { to: string; stars: number; project: string; note: string }): "ok" | "self" | "dup" | "invalid" | "auth" {
    const me = selectMe(state);
    if (!me || !state.team.some((t) => t.member_id === me.id)) return "auth";
    if (input.to === me.id) return "self";
    if (!state.team.some((t) => t.member_id === input.to) || !Number.isInteger(input.stars) || input.stars < 1 || input.stars > 5 || input.project.trim().length < 3) return "invalid";
    const project = input.project.trim();
    if (state.ratings.some((r) => r.from === me.id && r.to === input.to && r.project.toLowerCase() === project.toLowerCase())) return "dup";
    commit({ ...state, ratings: [{ id: uid("r"), from: me.id, to: input.to, stars: input.stars, project, note: input.note.trim(), at: new Date().toISOString() }, ...state.ratings] });
    return "ok";
  },

  addLog(text: string): boolean {
    const me = selectMe(state);
    if (!me || !state.team.some((t) => t.member_id === me.id) || text.trim().length < 5) return false;
    commit({ ...state, logs: [{ id: uid("l"), member_id: me.id, text: text.trim(), at: new Date().toISOString() }, ...state.logs] });
    return true;
  },

  issueDemerit(input: { member_id: string; points: number; reason: string }): boolean {
    const me = selectMe(state);
    if (me?.role !== "admin" || input.points < 1 || input.points > 5 || input.reason.trim().length < 5 || !state.team.some((t) => t.member_id === input.member_id)) return false;
    commit({ ...state, demerits: [{ id: uid("d"), ...input, reason: input.reason.trim(), issued_by: me.id, at: new Date().toISOString() }, ...state.demerits] });
    return true;
  },

  requestVault(kind: VaultKind): "ok" | "locked" | "dup" | "auth" {
    const me = selectMe(state);
    if (!me || !state.team.some((t) => t.member_id === me.id)) return "auth";
    const access = vaultAccess(scoreFor(me.id, state), state.vaultMin);
    if (!access.open) return "locked";
    if (state.vault.some((v) => v.member_id === me.id && v.kind === kind)) return "dup";
    commit({ ...state, vault: [...state.vault, { id: uid("v"), member_id: me.id, kind, status: "requested", code: null, at: new Date().toISOString() }] });
    return "ok";
  },

  issueVault(docId: string): boolean {
    const me = selectMe(state);
    const doc = state.vault.find((v) => v.id === docId);
    if (me?.role !== "admin" || !doc || doc.status === "issued") return false;
    commit({ ...state, vault: state.vault.map((v) => (v.id === docId ? { ...v, status: "issued" as const, code: certificateCode(`vault:${v.kind}`, v.member_id) } : v)) });
    return true;
  },

  setVaultMin(min: number): boolean {
    if (selectMe(state)?.role !== "admin" || !Number.isFinite(min) || min < 0 || min > 1000) return false;
    commit({ ...state, vaultMin: Math.round(min) });
    return true;
  },

  resetDemo() { commit(initial()); },
};
