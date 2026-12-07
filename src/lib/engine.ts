// Pure game/matching logic. No I/O, so it is shared by demo mode and Supabase mode.
import type { Circle, MatchResult, Profile } from "./types";

export const toDay = (d: Date = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
};

const dayDiff = (a: string, b: string): number =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

export const CHECKIN_XP = 10;
export const STREAK_BONUS_EVERY = 7;
export const STREAK_BONUS_XP = 50;

/** Daily check-in: same day is a no-op, next day extends, a gap resets to 1. */
export function applyCheckin(p: Profile, today: string = toDay()): { profile: Profile; gained: number; alreadyDone: boolean } {
  if (p.last_checkin === today) return { profile: p, gained: 0, alreadyDone: true };
  const continues = p.last_checkin !== null && dayDiff(p.last_checkin, today) === 1;
  const streak = continues ? p.streak + 1 : 1;
  const bonus = streak % STREAK_BONUS_EVERY === 0 ? STREAK_BONUS_XP : 0;
  const gained = CHECKIN_XP + bonus;
  return {
    profile: { ...p, streak, best_streak: Math.max(p.best_streak, streak), xp: p.xp + gained, last_checkin: today },
    gained,
    alreadyDone: false,
  };
}

/** Streak shown to the user is live: a missed day means it has already lapsed. */
export function liveStreak(p: Profile, today: string = toDay()): number {
  if (!p.last_checkin) return 0;
  return dayDiff(p.last_checkin, today) > 1 ? 0 : p.streak;
}

const LEVELS = [0, 100, 250, 500, 900, 1500, 2300, 3300];
export function levelFor(xp: number): { level: number; into: number; span: number; pct: number } {
  let level = 1;
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i]) level = i + 1;
  const floor = LEVELS[level - 1];
  const ceil = LEVELS[level] ?? floor + 1500;
  return { level, into: xp - floor, span: ceil - floor, pct: Math.min(100, Math.round(((xp - floor) / (ceil - floor)) * 100)) };
}

export function badgesFor(p: Profile, ctx: { attended: number; inCircle: boolean }): string[] {
  const out = ["first-step"];
  if (p.best_streak >= 3) out.push("spark");
  if (p.best_streak >= 7) out.push("momentum");
  if (ctx.attended >= 1) out.push("stage-ready");
  if (ctx.inCircle) out.push("circle-keeper");
  if (p.xp >= 500) out.push("rising-voice");
  if (p.xp >= 1500) out.push("changemaker");
  return out;
}

export function certificateCode(eventId: string, memberId: string): string {
  let h = 2166136261;
  for (const c of `${eventId}:${memberId}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return `IU-${(h >>> 0).toString(36).toUpperCase().padStart(7, "0")}`;
}

const norm = (s: string) => s.trim().toLowerCase();
const THEME_ALIASES: Record<string, string[]> = {
  "public speaking": ["debate", "leadership", "conquer stage fear"],
  startups: ["launch a startup", "tech", "finance"],
  wellness: ["make friends", "find mentors"],
  theatre: ["writing", "make friends"],
  finance: ["startups", "get internships"],
  design: ["tech", "writing"],
};

/** Explainable circle matching: interests + goals vs. circle theme, penalising full circles. */
export function matchCircles(p: Profile, circles: Circle[]): MatchResult[] {
  const wants = new Set([...p.interests, ...p.goals].map(norm));
  return circles
    .map((circle) => {
      const theme = norm(circle.theme);
      const reasons: string[] = [];
      let score = 0;
      if (wants.has(theme)) { score += 55; reasons.push(`You listed "${circle.theme}" as an interest`); }
      const related = (THEME_ALIASES[theme] ?? []).filter((k) => wants.has(k));
      if (related.length) { score += Math.min(30, related.length * 15); reasons.push(`Overlaps with your interest in ${related.join(", ")}`); }
      const free = circle.max_size - circle.member_ids.length;
      if (free <= 0) { score -= 40; reasons.push("Circle is full"); }
      else if (circle.member_ids.length >= 2) { score += 10; reasons.push("Already has an active group"); }
      else { score += 5; reasons.push("A fresh circle, shape its culture"); }
      return { circle, score: Math.max(0, Math.min(100, score)), reasons };
    })
    .sort((a, b) => b.score - a.score);
}
