"use client";
// Audience personas: the home page rewrites its hero copy, calls to action and journey for the visitor.
// Callers: src/app/page.tsx, src/components/PathChooser.tsx. Stores only the chosen persona id in localStorage.
import { useSyncExternalStore } from "react";

export type PersonaId = "student" | "college" | "brand" | "founder";
export type IconKey = "user" | "users" | "mic" | "flame" | "award" | "map" | "flag" | "calendar" | "chart" | "mail" | "rocket" | "handshake";

export interface JourneyStep { icon: IconKey; title: string; body: string; href: string; cta: string }
export interface Persona {
  id: PersonaId;
  label: string;
  blurb: string;
  icon: IconKey;
  sub: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
  journeyTitle: string;
  journey: JourneyStep[];
}

export const PERSONAS: Persona[] = [
  {
    id: "student", label: "Student or young professional", blurb: "Grow your voice, streak and network.", icon: "user",
    sub: "Join circles, practise in the Speak Booth, build a streak and collect certificates that anyone can verify.",
    primary: { label: "Join free", href: "/signin" }, secondary: { label: "Try the Speak Booth", href: "/coach" },
    journeyTitle: "From first hello to verified proof",
    journey: [
      { icon: "user", title: "Join in a minute", body: "Create your passport, pick your interests and goals. Free, with no forms to chase.", href: "/signin", cta: "Create passport" },
      { icon: "users", title: "Find your circle", body: "We rank circles of 10 to 12 peers against your goals and tell you exactly why they fit.", href: "/circles", cta: "See your matches" },
      { icon: "mic", title: "Speak and get scored", body: "Thirty seconds on a surprise topic. Honest feedback on pace, fillers and relevance.", href: "/coach", cta: "Open the Speak Booth" },
      { icon: "flame", title: "Build a streak", body: "Check in daily to earn XP, climb the ladder and unlock badges.", href: "/streak", cta: "Enter the Streak Arena" },
      { icon: "award", title: "Earn proof that verifies", body: "Every certificate carries a code anyone can check on a public page.", href: "/verify/IU-0FA3DM1", cta: "Try a verification" },
    ],
  },
  {
    id: "college", label: "College or institution", blurb: "Launch a chapter and track your campus.", icon: "flag",
    sub: "Plant a flag on the Atlas, get an event toolkit and a campus leaderboard, and give your students a national community.",
    primary: { label: "Plant a flag", href: "/atlas" }, secondary: { label: "How chapters work", href: "/chapters" },
    journeyTitle: "From your campus to the network",
    journey: [
      { icon: "map", title: "Find your city on the Atlas", body: "See which chapters already exist near you and how the network connects.", href: "/atlas", cta: "Open the Atlas" },
      { icon: "flag", title: "Get your launch kit", body: "A 90 day plan, the roles you need and a proposal for your administration, then apply in one click.", href: "/launch", cta: "Open the Launch Kit" },
      { icon: "calendar", title: "Run your first event", body: "Debates, workshops and circles you can host for your students.", href: "/events", cta: "Browse event formats" },
      { icon: "chart", title: "Track your campus", body: "A chapter leaderboard shows how your students are growing.", href: "/chapters", cta: "See chapter boards" },
      { icon: "award", title: "Issue certificates that verify", body: "Attendance turns into a certificate anyone can check online.", href: "/verify/IU-0FA3DM1", cta: "Try a verification" },
    ],
  },
  {
    id: "brand", label: "Company or brand", blurb: "Meet emerging talent through real programmes.", icon: "handshake",
    sub: "Sponsor events, see live impact and meet students who show up, speak up and build.",
    primary: { label: "Become a partner", href: "/partners" }, secondary: { label: "See the impact", href: "/impact" },
    journeyTitle: "From first look to a live partnership",
    journey: [
      { icon: "chart", title: "See the impact", body: "Reported community figures and live demo dashboards in one place.", href: "/impact", cta: "Open impact" },
      { icon: "calendar", title: "Choose where to show up", body: "Pick the events and formats that match the audience you want.", href: "/events", cta: "Browse events" },
      { icon: "mail", title: "Design a campaign", body: "Pick cities, audience and format, see a transparent reach estimate, then send it to our team.", href: "/studio", cta: "Open Sponsor Studio" },
      { icon: "users", title: "Meet the community", body: "Chapters across India connect you with students and young professionals.", href: "/atlas", cta: "Explore the Atlas" },
      { icon: "award", title: "Back real outcomes", body: "Certificates and streaks make participation measurable.", href: "/streak", cta: "See how progress works" },
    ],
  },
  {
    id: "founder", label: "Founder or aspiring entrepreneur", blurb: "Find co-founders, pitch and build.", icon: "rocket",
    sub: "Find a complementary co-founder, practise your pitch and join a community of builders.",
    primary: { label: "Find a co-founder", href: "/startup" }, secondary: { label: "Practise a pitch", href: "/coach" },
    journeyTitle: "From idea to a team that ships",
    journey: [
      { icon: "rocket", title: "Find a co-founder", body: "Match on the skills you offer and the skills you are missing.", href: "/startup", cta: "Start matching" },
      { icon: "mic", title: "Pitch in 30 seconds", body: "Practise in the Speak Booth and get honest feedback on clarity and pace.", href: "/coach", cta: "Open the Speak Booth" },
      { icon: "users", title: "Join a builder circle", body: "A steady group of peers for feedback and accountability.", href: "/circles", cta: "Find a circle" },
      { icon: "mail", title: "Apply to Mind Nutrients", body: "An invite-only weekly micro-sharing network for hard skills.", href: "/apply?kind=nutrients", cta: "Apply" },
      { icon: "flame", title: "Show your consistency", body: "A visible streak is proof you keep showing up.", href: "/streak", cta: "Build a streak" },
    ],
  },
];

// ---- tiny external store for the chosen persona ----
const KEY = "iu-persona";
const listeners = new Set<() => void>();
let current: PersonaId | null = null;
let loaded = false;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const v = window.localStorage.getItem(KEY);
    if (v && PERSONAS.some((p) => p.id === v)) current = v as PersonaId;
  } catch { /* storage blocked */ }
}

export function choosePersona(id: PersonaId | null) {
  current = id;
  try { if (id) window.localStorage.setItem(KEY, id); else window.localStorage.removeItem(KEY); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

export function usePersona(): Persona | null {
  const id = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => { load(); return current; },
    () => null,
  );
  return PERSONAS.find((p) => p.id === id) ?? null;
}
