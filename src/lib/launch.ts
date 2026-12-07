// Chapter Launch Kit: turns a college's basics into a 90 day plan, roles and a proposal. Pure logic; callers: src/app/launch/page.tsx.
// Targets are goals to aim for, scaled from the student count. They are not predictions.

export type Focus = "speaking" | "startups" | "wellness" | "mixed";
export const FOCUSES: { id: Focus; label: string }[] = [
  { id: "speaking", label: "Public speaking and debate" },
  { id: "startups", label: "Startups and building" },
  { id: "wellness", label: "Wellness and community" },
  { id: "mixed", label: "A balanced mix" },
];

export interface LaunchInput { college: string; city: string; state: string; students: number; focus: Focus; team: number }
export interface Phase { name: string; weeks: string; actions: string[] }
export interface LaunchPlan {
  phases: Phase[];
  roles: { role: string; owns: string }[];
  targets: { label: string; value: number }[];
  proposal: string[];
}

const SIGNATURE: Record<Focus, { event: string; recurring: string }> = {
  speaking: { event: "an Impromptu Debate open night", recurring: "weekly two minute speaking circles" },
  startups: { event: "a Blueprint pitch evening", recurring: "fortnightly co-founder matching sessions" },
  wellness: { event: "a Connect Circle welcome walk", recurring: "weekly peer circles of 10 to 12 students" },
  mixed: { event: "an open night with a debate round and a circle sign-up table", recurring: "weekly circles alternating speaking and wellness themes" },
};

const ROLES = [
  { role: "Chapter president", owns: "Vision, faculty relationship and the weekly sync" },
  { role: "Events lead", owns: "Venues, schedules and running each session" },
  { role: "Outreach lead", owns: "Sign-ups, posters and class visits" },
  { role: "Community lead", owns: "Circles, member care and feedback" },
  { role: "Content lead", owns: "Photos, recaps and social posts" },
  { role: "Partnerships lead", owns: "Local sponsors and guest speakers" },
];

export function planChapter(i: LaunchInput): LaunchPlan {
  const sig = SIGNATURE[i.focus];
  const students = Math.max(0, Math.round(i.students));
  return {
    phases: [
      { name: "Set up", weeks: "Weeks 1 and 2", actions: [
        `Recruit a core team of ${Math.max(3, i.team)} students and name a faculty advisor at ${i.college}.`,
        "Create each core member's InteractUp passport and join the national leads group.",
        "Book a regular room and a first date with the administration.",
      ] },
      { name: "Launch", weeks: "Weeks 3 and 4", actions: [
        `Host ${sig.event}, open to every year.`,
        "Visit classes to invite students and collect sign-ups on the Atlas page.",
        "Share photos and a recap to build momentum.",
      ] },
      { name: "Build the habit", weeks: "Weeks 5 to 8", actions: [
        `Start ${sig.recurring}.`,
        "Run a two week streak challenge with a campus leaderboard.",
        "Hold a Soft Skills Casing Challenge in teams of three.",
      ] },
      { name: "Showcase", weeks: "Weeks 9 to 12", actions: [
        "Host a campus showcase where members present what they have built or practised.",
        "Mark attendance so every participant receives a verifiable certificate.",
        `Write a short report for ${i.college} leadership and plan the next term.`,
      ] },
    ],
    roles: ROLES.slice(0, Math.min(ROLES.length, Math.max(3, i.team))),
    targets: [
      { label: "Students signed up by day 90", value: Math.round(students * 0.15) },
      { label: "Regular weekly participants", value: Math.round(students * 0.06) },
      { label: "Events and sessions held", value: 12 },
      { label: "Certificates issued", value: Math.round(students * 0.08) },
    ],
    proposal: [
      `To the leadership of ${i.college}, ${i.city}, ${i.state}.`,
      `We propose starting an InteractUp chapter on campus. InteractUp is a free national youth community for public speaking, leadership, wellness and building together, with chapters across India.`,
      `Over 90 days, a student team of ${Math.max(3, i.team)} will run ${sig.event} followed by ${sig.recurring}, aiming to reach about ${Math.round(students * 0.15)} of the ${students.toLocaleString("en-IN")} students.`,
      "Every participant who attends receives a certificate with a code that anyone can verify online. The chapter reports progress to the college at the end of each phase.",
      "We request a faculty advisor, a regular room and permission to announce events in classes. There is no cost to the college.",
    ],
  };
}
