// Content for the Growth Universe home page: the six planets, the five story chapters and the four audience portals.
// Callers: GalaxyExperience.tsx, GalaxyScene.tsx, ChooseOrbit.tsx, GalaxyFallback.tsx. Pure data, no side effects.
export type PlanetId = "voice" | "connect" | "achieve" | "build" | "explore" | "lead";

export interface PlanetDef {
  id: PlanetId;
  name: string;
  tag: string; // one short line shown on hover
  purpose: string;
  items: string[];
  href: string;
  cta: string;
  color: string; // dark / base tone
  color2: string; // light / glow tone
  radius: number; // planet size
  orbit: number; // orbit radius
  speed: number; // radians per second
  phase: number;
}

export const PLANETS: PlanetDef[] = [
  { id: "voice", name: "VOICE", tag: "Communication and confidence", purpose: "Find your voice. Practise out loud, get honest feedback and walk on stage without the fear.",
    items: ["Public speaking", "Impromptu challenges", "Debate competitions", "Speaker Booth"], href: "/coach", cta: "Enter the Speaker Booth",
    color: "#0a2a7a", color2: "#36c8ff", radius: 0.62, orbit: 4.0, speed: 0.085, phase: 0.3 },
  { id: "connect", name: "CONNECT", tag: "Community and relationships", purpose: "Small circles of real peers. Strangers become support systems and networks that last.",
    items: ["Student communities", "Networking", "Wellness circles", "Peer connections"], href: "/circles", cta: "Find your circle",
    color: "#2b0f6b", color2: "#b07cff", radius: 0.68, orbit: 5.3, speed: 0.074, phase: 1.4 },
  { id: "achieve", name: "ACHIEVE", tag: "Growth you can see", purpose: "Daily streaks, XP and certificates anyone can verify. Every small win becomes proof.",
    items: ["Daily streaks", "Leaderboards", "Certificates", "Challenges and milestones"], href: "/streak", cta: "Start a streak",
    color: "#6b4208", color2: "#ffd36b", radius: 0.66, orbit: 6.6, speed: 0.066, phase: 2.5 },
  { id: "build", name: "BUILD", tag: "Entrepreneurship and innovation", purpose: "Pitch ideas, find co-founders and turn a spark into something real, with people who ship.",
    items: ["Startup Launchpad", "Co-founder matching", "Startup ideas", "Entrepreneurship competitions"], href: "/startup", cta: "Meet co-founders",
    color: "#06483f", color2: "#35f0c4", radius: 0.7, orbit: 7.9, speed: 0.06, phase: 3.6 },
  { id: "explore", name: "EXPLORE", tag: "Opportunities and experiences", purpose: "Events, workshops, hackathons and competitions near you, with one-tap registration.",
    items: ["Events", "Workshops", "Hackathons", "Competitions", "College activities"], href: "/events", cta: "See what's on",
    color: "#5a0f55", color2: "#ff7fd0", radius: 0.64, orbit: 9.2, speed: 0.055, phase: 4.7 },
  { id: "lead", name: "LEAD", tag: "Leadership and professional growth", purpose: "Run a chapter, represent your campus and partner with institutions that back young leaders.",
    items: ["Leadership opportunities", "Student ambassadors", "Campus representatives", "Institutional partnerships"], href: "/chapters", cta: "Lead a chapter",
    color: "#1c0b5e", color2: "#8f6bff", radius: 0.78, orbit: 10.5, speed: 0.05, phase: 5.6 },
];

export interface Chapter {
  n: string;
  title: string;
  headline: string;
  body: string;
  planet: PlanetId | null; // which planet the camera visits
  accent: string;
  cta: { label: string; href: string };
  cta2?: { label: string; href: string };
}

export const CHAPTERS: Chapter[] = [
  { n: "01", title: "Discover yourself", headline: "Every great journey starts with a question.", planet: null, accent: "#8f6bff",
    body: "Who do you want to become? A short match quiz maps your strengths and interests, then points you to the circles, challenges and events that fit you.",
    cta: { label: "Take the match quiz", href: "/circles" }, cta2: { label: "Open my passport", href: "/passport" } },
  { n: "02", title: "Find your voice", headline: "Your ideas deserve to be heard.", planet: "voice", accent: "#36c8ff",
    body: "Thirty-second speaking challenges, friendly debates and honest feedback. Confidence is a habit, and this is where you practise it.",
    cta: { label: "Try the Speaker Booth", href: "/coach" }, cta2: { label: "Debates and events", href: "/events" } },
  { n: "03", title: "Find your people", headline: "Great things happen when people connect.", planet: "connect", accent: "#b07cff",
    body: "Circles of ten to twelve peers, ranked against your interests, with the reasons shown. Join one and you are no longer doing it alone.",
    cta: { label: "Find your circle", href: "/circles" } },
  { n: "04", title: "Build your future", headline: "Don't just dream. Build something.", planet: "build", accent: "#35f0c4",
    body: "Pitch an idea, meet co-founders who complement your skills and join a startup project with students across India.",
    cta: { label: "Meet co-founders", href: "/startup" }, cta2: { label: "Launch kit", href: "/launch" } },
  { n: "05", title: "Make your mark", headline: "Your achievements become your story.", planet: "achieve", accent: "#ffd36b",
    body: "Streaks, XP, competitions and certificates that verify with a code. Then step up and lead a chapter on your own campus.",
    cta: { label: "Start a streak", href: "/streak" }, cta2: { label: "Lead a chapter", href: "/chapters" } },
];

export interface Audience {
  id: "students" | "colleges" | "companies" | "founders";
  name: string;
  line: string;
  color: string;
  path: { label: string; note: string; href: string }[];
}

export const AUDIENCES: Audience[] = [
  { id: "students", name: "STUDENTS", line: "Discover opportunities, improve skills and connect with people.", color: "#36c8ff", path: [
    { label: "Practise in the Speaker Booth", note: "30-second prompts, instant feedback", href: "/coach" },
    { label: "Join a circle", note: "10-12 peers matched to you", href: "/circles" },
    { label: "Build a streak", note: "XP, badges and verifiable certificates", href: "/streak" },
    { label: "Register for an event", note: "Debates, workshops and summits", href: "/events" } ] },
  { id: "colleges", name: "COLLEGES", line: "Build student communities, organise events and discover talent.", color: "#b07cff", path: [
    { label: "Plant a flag on the Atlas", note: "Put your campus on the map", href: "/atlas" },
    { label: "Apply for a chapter", note: "A guided application, no forms chase", href: "/apply" },
    { label: "Get the launch kit", note: "Event toolkits and a campus leaderboard", href: "/launch" },
    { label: "See the impact", note: "Numbers reported by InteractUp", href: "/impact" } ] },
  { id: "companies", name: "COMPANIES & BRANDS", line: "Connect with emerging talent and explore partnerships.", color: "#ffd36b", path: [
    { label: "Open Sponsor Studio", note: "Design a programme around your goals", href: "/studio" },
    { label: "Meet our partners", note: "Who already backs the network", href: "/partners" },
    { label: "Explore live impact", note: "What sponsorship reaches", href: "/impact" },
    { label: "Sponsor an event", note: "Meet students where they compete", href: "/events" } ] },
  { id: "founders", name: "ENTREPRENEURS", line: "Find co-founders, build ideas and explore startup opportunities.", color: "#35f0c4", path: [
    { label: "Find a co-founder", note: "Matched on skills and stage", href: "/startup" },
    { label: "Launch kit", note: "Pitch, plan and ship", href: "/launch" },
    { label: "Founder events", note: "Fireside chats and pitch rounds", href: "/events" },
    { label: "Join a circle of builders", note: "Peers who build too", href: "/circles" } ] },
];
