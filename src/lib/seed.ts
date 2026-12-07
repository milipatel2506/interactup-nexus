// Synthetic DEMO data. All people, chapters and partners below are fictional.
import type { Announcement, Badge, Chapter, Circle, EventItem, ImpactStats, Partner, Profile } from "./types";

// Figures published on interactup.in, shown as "reported by InteractUp".
export const REPORTED_IMPACT = { members: 5000, colleges: 45, showcases: 120, initiatives: 14 };

export const BADGES: Badge[] = [
  { id: "first-step", name: "First Step", description: "Joined the community", icon: "Sparkles", xp_required: 0 },
  { id: "spark", name: "Spark", description: "Reach a 3-day streak", icon: "Flame", xp_required: null },
  { id: "stage-ready", name: "Stage Ready", description: "Attend your first debate", icon: "Mic", xp_required: null },
  { id: "circle-keeper", name: "Circle Keeper", description: "Join a wellness circle", icon: "HeartHandshake", xp_required: null },
  { id: "momentum", name: "Momentum", description: "Reach a 7-day streak", icon: "Zap", xp_required: null },
  { id: "rising-voice", name: "Rising Voice", description: "Earn 500 XP", icon: "TrendingUp", xp_required: 500 },
  { id: "changemaker", name: "Changemaker", description: "Earn 1500 XP", icon: "Crown", xp_required: 1500 },
];

export const CHAPTERS: Chapter[] = [
  ["Delhi Chapter", "Demo Institute of Technology", "New Delhi", "Delhi"],
  ["Mumbai Chapter", "Demo College of Commerce", "Mumbai", "Maharashtra"],
  ["Bengaluru Chapter", "Demo School of Management", "Bengaluru", "Karnataka"],
  ["Pune Chapter", "Demo Engineering College", "Pune", "Maharashtra"],
  ["Hyderabad Chapter", "Demo University", "Hyderabad", "Telangana"],
  ["Jaipur Chapter", "Demo Arts & Science College", "Jaipur", "Rajasthan"],
  ["Kolkata Chapter", "Demo Institute of Media", "Kolkata", "West Bengal"],
  ["Lucknow Chapter", "Demo Law College", "Lucknow", "Uttar Pradesh"],
  ["Chennai Chapter", "Demo Polytechnic", "Chennai", "Tamil Nadu"],
  ["Indore Chapter", "Demo Business School", "Indore", "Madhya Pradesh"],
].map(([name, college, city, state], i) => ({
  id: `ch-${i + 1}`, name, college, city, state, status: "active" as const,
}));

const FIRST = ["Aarav","Diya","Kabir","Meera","Rohan","Isha","Vivaan","Anika","Arjun","Sana","Neel","Tara","Dev","Riya","Kian","Zoya","Yash","Naina","Veer","Pooja"];
const LAST = ["Sharma","Iyer","Khan","Patel","Reddy","Das","Singh","Nair","Mehta","Joshi"];
const INTERESTS = ["public speaking","debate","wellness","startups","design","finance","writing","tech","theatre","leadership"];
const GOALS = ["conquer stage fear","build a network","launch a startup","find mentors","make friends","get internships"];

export const MEMBERS: Profile[] = Array.from({ length: 40 }, (_, i) => {
  const first = FIRST[i % FIRST.length];
  const last = LAST[(i * 3) % LAST.length];
  const xp = 40 + ((i * 137) % 1700);
  const streak = (i * 7) % 15;
  return {
    id: `m-${i + 1}`,
    full_name: `${first} ${last}`,
    handle: `${first}${last}${i + 1}`.toLowerCase(),
    role: i === 0 ? "admin" : "member",
    chapter_id: CHAPTERS[i % CHAPTERS.length].id,
    headline: i % 3 === 0 ? "Student builder" : i % 3 === 1 ? "MBA aspirant" : "Creative explorer",
    city: CHAPTERS[i % CHAPTERS.length].city,
    interests: [INTERESTS[i % 10], INTERESTS[(i + 3) % 10], INTERESTS[(i + 6) % 10]],
    goals: [GOALS[i % 6], GOALS[(i + 2) % 6]],
    xp, streak, best_streak: streak + (i % 5), last_checkin: null,
  };
});

const day = (offset: number, hour = 18) => {
  const d = new Date(); d.setDate(d.getDate() + offset); d.setHours(hour, 0, 0, 0); return d.toISOString();
};

export const EVENTS: EventItem[] = [
  { id: "e-1", title: "Impromptu Debates & Stage Presence", kind: "debate", description: "Surprise topic, two minutes, zero excuses. Get certified-winner feedback in a friendly room.", starts_at: day(2), mode: "online", venue: null, capacity: 60, xp_reward: 80, chapter_id: null, sponsor_id: null },
  { id: "e-2", title: "Connect Circle Wellness Mixer", kind: "circle", description: "Curated bonding games and honest stories with 10-12 peers who get it.", starts_at: day(4), mode: "online", venue: null, capacity: 40, xp_reward: 60, chapter_id: null, sponsor_id: null },
  { id: "e-3", title: "Collaborative Soft Skills Casing Challenge", kind: "challenge", description: "Solve a real business problem in teams of three. Practise leading and listening.", starts_at: day(7), mode: "hybrid", venue: "Delhi Chapter Hub", capacity: 90, xp_reward: 120, chapter_id: "ch-1", sponsor_id: "p-1" },
  { id: "e-4", title: "Founders Fireside: From Idea to First Customer", kind: "webinar", description: "Three early-stage founders on what they got wrong and what finally worked.", starts_at: day(10), mode: "online", venue: null, capacity: 300, xp_reward: 50, chapter_id: null, sponsor_id: "p-2" },
  { id: "e-5", title: "Public Speaking Fluency Bootcamp", kind: "workshop", description: "A four-person coaching format that rebuilds how you structure and deliver ideas.", starts_at: day(12), mode: "online", venue: null, capacity: 24, xp_reward: 100, chapter_id: null, sponsor_id: null },
  { id: "e-6", title: "National Youth Leadership Summit", kind: "summit", description: "Two days of keynotes, pitch rounds and chapter showdowns across India.", starts_at: day(30, 10), mode: "in_person", venue: "New Delhi", capacity: 800, xp_reward: 300, chapter_id: null, sponsor_id: "p-1" },
  { id: "e-7", title: "Mumbai Open Mic & Debate Night", kind: "debate", description: "Chapter-hosted open mic with live judges and a crowd vote.", starts_at: day(-6), mode: "in_person", venue: "Mumbai", capacity: 120, xp_reward: 90, chapter_id: "ch-2", sponsor_id: null },
];

export const CIRCLES: Circle[] = [
  { id: "c-1", name: "Stage Fright Survivors", theme: "public speaking", description: "Small, safe reps at speaking up. Weekly prompts, kind feedback.", max_size: 12, member_ids: ["m-2","m-5","m-9"] },
  { id: "c-2", name: "Quiet Builders", theme: "startups", description: "Early founders and side-project people trading honest progress updates.", max_size: 12, member_ids: ["m-3","m-8"] },
  { id: "c-3", name: "Wellness Table", theme: "wellness", description: "A steady circle for stress, burnout and big-life-decision talk.", max_size: 10, member_ids: ["m-4","m-6","m-12","m-13"] },
  { id: "c-4", name: "Story & Stage Collective", theme: "theatre", description: "Writers, script readers and weekend actors making small shows.", max_size: 12, member_ids: ["m-7"] },
  { id: "c-5", name: "Money & Markets Club", theme: "finance", description: "MBA, CA and curious minds decoding markets and careers.", max_size: 12, member_ids: ["m-10","m-11"] },
  { id: "c-6", name: "Design Lab", theme: "design", description: "Share work-in-progress, get sharper feedback, ship better.", max_size: 12, member_ids: [] },
];

export const PARTNERS: Partner[] = [
  { id: "p-1", name: "Demo Bank Foundation", industry: "Finance", tier: "gold", status: "active" },
  { id: "p-2", name: "Demo Labs", industry: "Technology", tier: "silver", status: "active" },
  { id: "p-3", name: "Demo Media House", industry: "Media", tier: "community", status: "active" },
];

export const ANNOUNCEMENTS: Announcement[] = [
  { id: "a-1", title: "Chapter applications are open", body: "Bring InteractUp to your college. Applications close at the end of the month.", pinned: true, created_at: day(-1) },
  { id: "a-2", title: "Streak Arena leaderboard resets Monday", body: "Check in daily to climb the ladder before the weekly reset.", pinned: false, created_at: day(-3) },
];

export function seedStats(): ImpactStats {
  return { members: MEMBERS.length, chapters: CHAPTERS.length, events: EVENTS.length, attendances: 128 };
}
