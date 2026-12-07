// Sponsor Studio: transparent reach estimate for a brand campaign. Pure logic; callers: src/app/studio/page.tsx.
// The estimate scales the demo members in each chosen city up to the community size reported by InteractUp.
// It is a planning aid with a stated range, never a guarantee.
import type { Chapter, Profile } from "./types";

export type CampaignFormat = "event" | "circle" | "challenge";
export const FORMATS: { id: CampaignFormat; label: string; blurb: string; engageRate: number; perWeek: number }[] = [
  { id: "event", label: "Event sponsorship", blurb: "Brand your debate, workshop or summit with a speaking slot and onsite presence.", engageRate: 0.28, perWeek: 0.5 },
  { id: "circle", label: "Circle partnership", blurb: "Support small peer circles with a recurring themed session.", engageRate: 0.12, perWeek: 1 },
  { id: "challenge", label: "Challenge or hackathon", blurb: "Set a real problem for teams and meet the best problem solvers.", engageRate: 0.18, perWeek: 0.25 },
];
export const AUDIENCE_TAGS = ["public speaking", "debate", "wellness", "startups", "design", "finance", "writing", "tech", "theatre", "leadership"] as const;
export const DURATIONS = [4, 8, 12] as const;

export interface StudioInput { cities: string[]; audience: string[]; format: CampaignFormat; weeks: number; budget: number }
export interface StudioResult {
  perCity: { city: string; community: number; matching: number }[];
  reachable: number;
  engaged: { low: number; mid: number; high: number };
  sessions: number;
  costPerEngaged: number | null;
  deliverables: string[];
  timeline: { when: string; what: string }[];
  assumptions: string[];
}

const DELIVERABLES: Record<CampaignFormat, string[]> = {
  event: ["Sponsor name on event pages and certificates", "A 5 minute speaking or product slot", "Onsite table or booth where the format is in person", "Post-event attendee summary"],
  circle: ["Themed session hosted for each participating circle", "Sponsor mention in circle updates", "Short member feedback form", "Summary of themes members raised"],
  challenge: ["A real problem statement from your team", "Mentor slots for your staff", "Judging seat on the final showcase", "Shortlist of standout participants (with their consent)"],
};

export function planCampaign(input: StudioInput, profiles: Profile[], chapters: Chapter[], reportedMembers: number): StudioResult {
  const fmt = FORMATS.find((f) => f.id === input.format) ?? FORMATS[0];
  const scale = profiles.length > 0 ? reportedMembers / profiles.length : 0;
  const perCity = input.cities.map((city) => {
    const ids = chapters.filter((c) => c.city === city).map((c) => c.id);
    const here = profiles.filter((p) => p.chapter_id && ids.includes(p.chapter_id));
    const match = input.audience.length === 0 ? here : here.filter((p) => p.interests.some((i) => input.audience.includes(i)));
    return { city, community: Math.round(here.length * scale), matching: Math.round(match.length * scale) };
  });
  const reachable = perCity.reduce((n, c) => n + c.matching, 0);
  const sessions = Math.max(1, Math.round(input.weeks * fmt.perWeek));
  const repeat = Math.min(1.5, 1 + 0.1 * (sessions - 1));
  const mid = Math.round(reachable * fmt.engageRate * repeat);
  const engaged = { low: Math.round(mid * 0.7), mid, high: Math.round(mid * 1.3) };
  return {
    perCity, reachable, engaged, sessions,
    costPerEngaged: mid > 0 && input.budget > 0 ? Math.round(input.budget / mid) : null,
    deliverables: DELIVERABLES[fmt.id],
    timeline: [
      { when: "Week 1", what: "Kick-off call, brief and brand assets shared" },
      { when: `Weeks 2 to ${Math.max(2, input.weeks - 1)}`, what: `${sessions} ${fmt.id === "circle" ? "circle session" : fmt.id === "event" ? "event" : "challenge round"}${sessions > 1 ? "s" : ""} across ${input.cities.length || 0} ${input.cities.length === 1 ? "city" : "cities"}` },
      { when: `Week ${input.weeks}`, what: "Wrap-up report and recommended next steps" },
    ],
    assumptions: [
      `Demo members per chosen city are scaled up to the ${reportedMembers.toLocaleString("en-IN")} members reported by InteractUp (x${scale.toFixed(0)}).`,
      `Audience filter keeps members whose interests match your tags${input.audience.length === 0 ? " (none chosen, so everyone counts)" : ""}.`,
      `${Math.round(fmt.engageRate * 100)}% of the matching community is assumed to engage per ${fmt.label.toLowerCase()}, with up to 50% extra from repeat sessions.`,
      "The range shown is 70% to 130% of the middle estimate. This is a planning estimate, not a guarantee.",
    ],
  };
}
