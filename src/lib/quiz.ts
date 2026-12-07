// Initiative matchmaker quiz. Pure logic. Initiatives mirror the programmes listed on the original site.

export const PROFILES = ["Student", "MBA or CA aspirant", "Working professional", "Creator or founder"] as const;
export const PRIORITIES = ["Public speaking", "Wellness and friendships", "Startups and building", "Career and networking", "Creative expression"] as const;
export const COMMITMENTS = ["1 to 2 hours a week", "3 to 5 hours a week", "6 or more hours a week"] as const;

export interface Answers { profile: number; priority: number; commitment: number }

export interface Initiative {
  id: string;
  name: string;
  blurb: string;
  href: string;
  priority: number[]; // indexes into PRIORITIES this fits
  profiles: number[]; // indexes into PROFILES this suits best
  hours: number; // index into COMMITMENTS (minimum commitment)
}

export const INITIATIVES: Initiative[] = [
  { id: "impromptu", name: "Impromptu Debates", blurb: "Surprise topic, two minutes, friendly feedback and a certified badge.", href: "/events", priority: [0], profiles: [0, 1], hours: 0 },
  { id: "fluency", name: "Certified Fluency Coaching", blurb: "Weekly small-group coaching that rebuilds how you structure and deliver ideas.", href: "/coach", priority: [0, 3], profiles: [0, 1, 2], hours: 1 },
  { id: "connect", name: "Connect Circle", blurb: "A steady circle of 10 to 12 peers for honest conversation and support.", href: "/circles", priority: [1], profiles: [0, 1, 2, 3], hours: 0 },
  { id: "casing", name: "Soft Skills Casing Challenge", blurb: "Solve a real problem in teams of three. Practise leading and listening.", href: "/events", priority: [3, 2], profiles: [0, 1], hours: 1 },
  { id: "blueprint", name: "Blueprint Syndicate", blurb: "Co-create business ideas and co-lead startup projects.", href: "/circles", priority: [2], profiles: [3, 0, 1], hours: 2 },
  { id: "nutrients", name: "Mind Nutrients", blurb: "An invite-only weekly micro-sharing network for hard skills.", href: "/circles", priority: [2, 3], profiles: [2, 3, 1], hours: 0 },
  { id: "linkedin", name: "LinkedIn Personal Branding", blurb: "Build reach and network with intent. Turn wins into posts.", href: "/streak#linkedin", priority: [3], profiles: [2, 1, 0], hours: 0 },
  { id: "theatre", name: "Weirdo Theatre Collective", blurb: "Writing, script reading and live acting meetups.", href: "/circles", priority: [4], profiles: [0, 3], hours: 1 },
  { id: "professionals", name: "City Professionals Meetups", blurb: "Local MBA, CA and corporate networking with referrals.", href: "/chapters", priority: [3], profiles: [1, 2], hours: 1 },
];

export interface Recommendation { initiative: Initiative; score: number; reasons: string[] }

export function recommend(a: Answers): Recommendation[] {
  return INITIATIVES.map((initiative) => {
    const reasons: string[] = [];
    let score = 0;
    if (initiative.priority.includes(a.priority)) { score += 50; reasons.push(`Fits your priority: ${PRIORITIES[a.priority].toLowerCase()}`); }
    if (initiative.profiles.includes(a.profile)) { score += 30; reasons.push(`Popular with ${PROFILES[a.profile].toLowerCase()}s`); }
    if (initiative.hours <= a.commitment) { score += 20; reasons.push(`Works with ${COMMITMENTS[a.commitment]}`); }
    else score -= 15;
    return { initiative, score: Math.max(0, Math.min(100, score)), reasons };
  })
    .sort((x, y) => y.score - x.score)
    .slice(0, 3);
}
