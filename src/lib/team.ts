// Team portal domain: roster, tasks, peer ratings, accountability, Career Vault. Pure logic + demo seed.
// Callers: src/lib/store.ts (state + actions), src/app/team/page.tsx, src/app/admin/page.tsx, src/app/verify/[code]/page.tsx.

export interface TeamEntry { member_id: string; title: string; tenure: string; joined: string }

export type TaskStatus = "open" | "claimed" | "submitted" | "done";
export interface Task {
  id: string;
  title: string;
  detail: string;
  points: number;
  status: TaskStatus;
  claimed_by: string | null;
  team_ids: string[]; // claimant plus accepted teammates; all share the award
  note: string; // submission note from the claimant
  review: string; // admin feedback on rejection
}

export interface Invite { id: string; task_id: string; from: string; to: string; status: "pending" | "accepted" | "declined" }
export interface Rating { id: string; from: string; to: string; stars: number; project: string; note: string; at: string }
export interface Demerit { id: string; member_id: string; points: number; reason: string; issued_by: string; at: string }
export interface LogEntry { id: string; member_id: string; text: string; at: string }

export type VaultKind = "offer" | "tenure" | "lor";
export interface VaultDoc { id: string; member_id: string; kind: VaultKind; status: "requested" | "issued"; code: string | null; at: string }

export const VAULT_KINDS: { id: VaultKind; label: string; blurb: string }[] = [
  { id: "offer", label: "Executive offer letter", blurb: "Confirms your role on the InteractUp core team." },
  { id: "tenure", label: "Certificate of tenure", blurb: "Recognises a completed term of service." },
  { id: "lor", label: "Letter of recommendation", blurb: "A written recommendation from the leadership team." },
];

export const MAX_ACTIVE_CLAIMS = 2;
export const DEFAULT_VAULT_MIN = 60;

// Accountability policy: sanctions scale with the demerit points actually on record.
export const POLICY = [
  { from: 0, label: "Good standing", rule: "No demerits on record." },
  { from: 1, label: "Notice", rule: "A reminder. No loss of access. Clears when a term ends." },
  { from: 3, label: "Warning", rule: "Written warning. Career Vault requests are paused until a lead reviews." },
  { from: 5, label: "Review", rule: "Leadership reviews the role. Vault stays locked until the review closes." },
] as const;

export const standing = (demeritPoints: number) => [...POLICY].reverse().find((p) => demeritPoints >= p.from) ?? POLICY[0];

export interface Score { member_id: string; points: number; tasks: number; demerits: number; logs: number; avgRating: number | null }

export interface ScoreData { tasks: Task[]; demerits: Demerit[]; logs: LogEntry[]; ratings: Rating[] }

/** Points = awarded task points + 2 per log entry (capped at 20) - demerit points. Never below zero. */
export function scoreFor(memberId: string, d: ScoreData): Score {
  const done = d.tasks.filter((t) => t.status === "done" && t.team_ids.includes(memberId));
  const taskPts = done.reduce((n, t) => n + t.points, 0);
  const logs = d.logs.filter((l) => l.member_id === memberId).length;
  const dem = d.demerits.filter((x) => x.member_id === memberId).reduce((n, x) => n + x.points, 0);
  const got = d.ratings.filter((r) => r.to === memberId);
  const avg = got.length ? Math.round((got.reduce((n, r) => n + r.stars, 0) / got.length) * 10) / 10 : null;
  return { member_id: memberId, points: Math.max(0, taskPts + Math.min(logs * 2, 20) - dem), tasks: done.length, demerits: dem, logs, avgRating: avg };
}

export function leaderboard(team: TeamEntry[], d: ScoreData): (Score & { rank: number })[] {
  return team
    .map((t) => scoreFor(t.member_id, d))
    .sort((a, b) => b.points - a.points || (b.avgRating ?? 0) - (a.avgRating ?? 0))
    .map((s, i) => ({ ...s, rank: i + 1 }));
}

export function vaultAccess(score: Score, min: number): { open: boolean; reason: string } {
  const st = standing(score.demerits);
  if (st.from >= 3) return { open: false, reason: `Paused: ${st.label.toLowerCase()} on record.` };
  if (score.points < min) return { open: false, reason: `Unlocks at ${min} points. You have ${score.points}.` };
  return { open: true, reason: "Unlocked." };
}

export const activeClaims = (tasks: Task[], memberId: string) => tasks.filter((t) => t.team_ids.includes(memberId) && (t.status === "claimed" || t.status === "submitted")).length;

// Fixed ISO dates keep the seed deterministic across prerender and client.
const D = (d: string) => `2026-${d}T10:00:00.000Z`;

export const TEAM_SEED: TeamEntry[] = [
  { member_id: "m-1", title: "President", tenure: "2025-26", joined: D("01-05") },
  { member_id: "m-2", title: "Head of Community", tenure: "2025-26", joined: D("01-12") },
  { member_id: "m-3", title: "Head of Events", tenure: "2025-26", joined: D("01-12") },
  { member_id: "m-4", title: "Chapters Lead", tenure: "2025-26", joined: D("02-01") },
  { member_id: "m-5", title: "Partnerships Associate", tenure: "2025-26", joined: D("02-10") },
  { member_id: "m-6", title: "Content Associate", tenure: "2025-26", joined: D("03-01") },
];

export const TASKS_SEED: Task[] = [
  { id: "t-1", title: "Host a campus debate open", detail: "Run one open-floor debate and share five photos and a headcount.", points: 40, status: "done", claimed_by: "m-3", team_ids: ["m-3", "m-2"], note: "Held at 48 attendees.", review: "" },
  { id: "t-2", title: "Onboard two new chapter leads", detail: "Walk two approved chapters through their first month.", points: 30, status: "done", claimed_by: "m-4", team_ids: ["m-4"], note: "Both onboarded.", review: "" },
  { id: "t-3", title: "Write the monthly community digest", detail: "800 words covering events, wins and member spotlights.", points: 25, status: "open", claimed_by: null, team_ids: [], note: "", review: "" },
  { id: "t-4", title: "Source three partner introductions", detail: "Three warm introductions to organisations that fit our audience.", points: 35, status: "open", claimed_by: null, team_ids: [], note: "", review: "" },
  { id: "t-5", title: "Redesign the member welcome email", detail: "Draft and test a new welcome sequence.", points: 20, status: "claimed", claimed_by: "m-6", team_ids: ["m-6"], note: "", review: "" },
];

export const RATINGS_SEED: Rating[] = [
  { id: "r-1", from: "m-2", to: "m-3", stars: 5, project: "Campus debate open", note: "Calm under pressure and great with first-time speakers.", at: D("04-02") },
  { id: "r-2", from: "m-3", to: "m-4", stars: 4, project: "Chapter onboarding", note: "Thorough. Could document the checklist.", at: D("04-09") },
];

export const DEMERITS_SEED: Demerit[] = [
  { id: "d-1", member_id: "m-5", points: 1, reason: "Missed the weekly sync twice without notice.", issued_by: "m-1", at: D("03-20") },
];

export const LOGS_SEED: LogEntry[] = [
  { id: "l-1", member_id: "m-2", text: "Ran the Sunday circle check-in. Four new members joined.", at: D("04-05") },
];
