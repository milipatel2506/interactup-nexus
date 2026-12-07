"use client";
// COSMIC GUIDE: a 3D astronaut that rides along the scroll journey, talks through a glass speech bubble, and asks the visitor
// one real question ("Who do you want to become?") whose answer lights up a planet and steers the camera there.
// Caller: GalaxyExperience.tsx (inside the pinned HUD layer). Inputs are the page's scroll state; outputs are three callbacks
// (onPick: highlight a planet, onJourney: scroll to its chapter, onAll: back to the galaxy view). Writes one sessionStorage key,
// "cosmic-guide-intro", so the welcome plays once per session.
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, ChevronRight, Crown, Mic, Rocket, Trophy, Users, Volume2, X } from "lucide-react";
import { PLANETS, type PlanetId } from "./data";
import type { Pose } from "./AstronautScene";

const AstronautScene = dynamic(() => import("./AstronautScene"), { ssr: false });

type Stage = "home" | "galaxy" | "discover" | "chosen" | PlanetId;
interface Props {
  mode: "intro" | "galaxy" | "story"; selected: PlanetId | null; chapterPlanet: PlanetId | null; chapterSide: 1 | -1; reduce: boolean; webgl: boolean;
  onPick: (id: PlanetId | null) => void; onJourney: (id: PlanetId) => void; onAll: () => void;
}

const MESSAGES: Record<Exclude<Stage, "chosen">, string[]> = {
  home: ["Hey, explorer! Welcome to your growth universe. Scroll down to start your journey!"],
  galaxy: ["Six worlds, one universe. Drag to spin the galaxy, then click a planet to fly there."],
  discover: ["Every great journey starts with a question. Who do you want to become?"],
  voice: ["Every great journey begins with finding your voice. Ready to make yours heard?"],
  connect: ["No explorer succeeds alone! Meet your people, build connections and find your community."],
  achieve: ["Every little step counts. Build your streak, collect achievements and celebrate your progress!"],
  build: ["Have an idea that could change the world? This is where imagination turns into innovation!"],
  explore: ["New adventures are waiting! Discover events, workshops, competitions and opportunities."],
  lead: ["You've come this far, explorer. Now it's your turn to inspire others and make your mark!"],
};
const INTRO = ["Hey, explorer! 👋 Welcome to InteractUp.", "Scroll down to start your journey ↓"];
const KEY = "cosmic-guide-intro";

// The five answers to "Who do you want to become?", each pointing at one planet.
const PATHS: { planet: PlanetId; title: string; sub: string; icon: typeof Mic; reply: string }[] = [
  { planet: "voice", title: "A confident communicator", sub: "I want to find my voice.", icon: Mic, reply: "That's the spirit! Let's find your voice and make sure the world hears it." },
  { planet: "connect", title: "A well-connected individual", sub: "I want to meet amazing people.", icon: Users, reply: "Your people are out there, explorer! Let's find your community." },
  { planet: "achieve", title: "A high achiever", sub: "I want to develop my skills.", icon: Trophy, reply: "Every little step counts. Let's turn your ambition into achievements!" },
  { planet: "build", title: "An entrepreneur", sub: "I want to build something.", icon: Rocket, reply: "Big ideas deserve big adventures. Let's build something extraordinary!" },
  { planet: "lead", title: "A future leader", sub: "I want to inspire others.", icon: Crown, reply: "Your universe is waiting for you to make your mark. Let's lead the way!" },
];
const POSE: Record<Stage, Pose> = { home: "wave", galaxy: "idle", discover: "idle", chosen: "cheer", voice: "gesture", connect: "wave", achieve: "celebrate", build: "point", explore: "look", lead: "confident" };

// Where the astronaut hovers, as [horizontal %, bottom px]. It sits beside the planet, away from the text and the info panel.
function spot(stage: Stage, side: 1 | -1, selected: boolean, story: boolean): [number, number] {
  if (selected) return [43, 58];
  if (stage === "home") return [88, 58];
  if (stage === "galaxy") return [88, 74];
  if (stage === "chosen") return story ? [60, 58] : [64, 58]; // story: the planet sits right of the chapter text, the bubble must clear that text
  return side === 1 ? [37, 58] : [66, 58];
}

const watchPhone = (cb: () => void) => { const m = window.matchMedia("(max-width: 639px)"); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); };

/** On phones the bubble tucks itself away after a few seconds (tap the astronaut to hear it again). Mounts with the bubble. */
function AutoHide({ on, onDone }: { on: boolean; onDone: () => void }) {
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(onDone, 7500);
    return () => clearTimeout(t);
  }, [on, onDone]);
  return null;
}

/** Types out its lines one by one. Remount it (change `key`) to start over. */
function Typed({ lines, instant }: { lines: string[]; instant: boolean }) {
  const [pos, setPos] = useState({ i: 0, n: 0 });
  useEffect(() => {
    if (instant) return;
    const id = setInterval(() => {
      setPos((p) => {
        const len = lines[p.i].length;
        if (p.n < len) return { i: p.i, n: p.n + 1 };
        if (p.i < lines.length - 1 && p.n < len + 55) return { i: p.i, n: p.n + 1 }; // hold the finished line for a moment
        if (p.i < lines.length - 1) return { i: p.i + 1, n: 0 };
        return p;
      });
    }, 32);
    return () => clearInterval(id);
  }, [lines, instant]);
  const line = lines[instant ? lines.length - 1 : pos.i];
  const shown = instant ? line : line.slice(0, Math.min(pos.n, line.length));
  return <span aria-live="polite" aria-label={line}>{shown}<span aria-hidden className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] animate-pulse bg-cyan-200/80" /></span>;
}

export function CosmicGuide({ mode, selected, chapterPlanet, chapterSide, reduce, webgl, onPick, onJourney, onAll }: Props) {
  const base: Exclude<Stage, "chosen"> = selected ?? (mode === "story" ? chapterPlanet ?? "discover" : mode === "galaxy" ? "galaxy" : "home");
  const [hidden, setHidden] = useState(false);
  const [seenIntro, setSeenIntro] = useState<boolean | null>(null); // null until sessionStorage is read
  const [replay, setReplay] = useState(0);
  const [path, setPath] = useState<PlanetId | null>(null); // the planet the visitor chose
  const [picked, setPicked] = useState<PlanetId | null>(null); // the option that is mid-animation
  const [askOpen, setAskOpen] = useState(false); // question opened from the chip
  const [dismissed, setDismissed] = useState(false); // question skipped, so chapter 01 stops opening it by itself
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phone = useSyncExternalStore(watchPhone, () => window.matchMedia("(max-width: 639px)").matches, () => false);
  const [quietFor, setQuietFor] = useState(""); // message whose bubble a phone visitor has let fade away

  useEffect(() => {
    const t = setTimeout(() => {
      let seen = false;
      try { seen = sessionStorage.getItem(KEY) === "1"; sessionStorage.setItem(KEY, "1"); } catch { /* private mode: just play it */ }
      setSeenIntro(seen);
    }, 900);
    return () => { clearTimeout(t); if (timer.current) clearTimeout(timer.current); };
  }, []);

  if (seenIntro === null) return null; // waits ~1s so the guide arrives after the page loads

  const canAsk = base === "home" || base === "galaxy" || base === "discover";
  const stage: Stage = path && (base === "galaxy" || base === "discover") ? "chosen" : base;
  const panelOpen = canAsk && !path && (askOpen || (base === "discover" && !dismissed));
  const chosen = PATHS.find((p) => p.planet === path) ?? null;
  const lines = stage === "chosen" && chosen ? [chosen.reply] : stage === "home" && !seenIntro ? INTRO : MESSAGES[stage as Exclude<Stage, "chosen">];
  const [x, y] = spot(stage, chapterSide, !!selected, mode === "story");
  const msgKey = `${stage}-${path ?? ""}-${replay}`;

  const commit = (id: PlanetId) => { setPicked(null); setPath(id); setAskOpen(false); onPick(id); setReplay((n) => n + 1); };
  const choose = (id: PlanetId) => {
    if (picked) return;
    setPicked(id);
    if (reduce) commit(id); else timer.current = setTimeout(() => commit(id), 650);
  };
  const changePath = () => { setPath(null); onPick(null); setAskOpen(true); setDismissed(false); };
  const skip = () => { setAskOpen(false); setDismissed(true); };

  if (hidden) {
    return (
      <button type="button" onClick={() => setHidden(false)} aria-label="Open the Cosmic Guide" title="Cosmic Guide"
        className="pointer-events-auto absolute bottom-4 right-4 z-30 grid h-12 w-12 place-items-center rounded-full border border-white/25 bg-[#0b0d24]/70 text-2xl shadow-[0_0_24px_-4px_rgba(143,107,255,0.8)] backdrop-blur-xl transition-transform hover:scale-110 sm:right-16">
        <span aria-hidden>🧑‍🚀</span>
      </button>
    );
  }

  // Same horizontal anchor for the astronaut and its panel; clamped so neither can leave the screen.
  const left = `clamp(min(330px, 50%), ${x}%, calc(100% - var(--gw) / 2 - 28px))`;
  const glass = "border border-cyan-200/30 bg-[#0b0d24]/72 max-sm:bg-[#0b0d24]/95 text-white shadow-[0_0_28px_-6px_rgba(143,107,255,0.75),0_0_14px_-6px_rgba(54,200,255,0.7)] backdrop-blur-xl";
  const ease = "1.6s cubic-bezier(.22,.8,.2,1)";

  return (
    <div className="pointer-events-none absolute inset-0 z-30" style={{ "--gw": "clamp(150px, 25vh, 250px)", "--y": `${y}px` } as CSSProperties}>
      {/* the question panel, next to the astronaut */}
      <AnimatePresence>
        {panelOpen && (
          <motion.div
            key="ask" role="dialog" aria-label="Choose your path"
            onKeyDown={(e) => { if (e.key === "Escape") skip(); }}
            initial={reduce ? false : { opacity: 0, x: 16, scale: 0.97 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={reduce ? undefined : { opacity: 0, x: 10, scale: 0.98 }} transition={{ duration: 0.35 }}
            className={`pointer-events-auto absolute max-h-[calc(100%-110px)] w-[min(350px,calc(100vw-1.5rem))] overflow-y-auto rounded-[28px] p-4 max-lg:!left-1/2 max-lg:![translate:-50%_0] max-lg:!bottom-[calc(var(--y)+var(--gw)*1.85+8px)] max-sm:!bottom-3 max-sm:!w-[calc(100vw-1.5rem)] ${glass}`}
            style={{ left, bottom: y, translate: "calc(-100% - var(--gw) / 2 - 8px) 0", transition: reduce ? "none" : `left ${ease}, bottom ${ease}` }}
          >
            <p className="text-[0.7rem] font-semibold tracking-[0.3em] text-cyan-200/80">CHOOSE YOUR DESTINY</p>
            <h3 className="mt-1.5 text-[1.02rem] font-semibold leading-snug">Every great journey starts with a question. Who do you want to become?</h3>
            <p className="mt-1 text-sm text-white/65">Choose your path, explorer!</p>
            <ul className="mt-3 grid gap-2">
              {PATHS.map((p, i) => {
                const pl = PLANETS.find((d) => d.id === p.planet)!;
                const Icon = p.icon;
                const on = picked === p.planet;
                return (
                  <motion.li key={p.planet} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: picked && !on ? 0.4 : 1, y: 0, scale: on ? 1.03 : 1 }} transition={{ delay: reduce ? 0 : 0.08 * i, duration: 0.3 }}>
                    <button type="button" onClick={() => choose(p.planet)} data-sound="open" aria-label={`${p.title}. ${p.sub}`}
                      className="group relative flex w-full items-center gap-3 overflow-hidden rounded-2xl border bg-white/[0.05] px-3 py-2.5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/[0.11] focus-visible:bg-white/[0.11] focus-visible:outline-none"
                      style={{ borderColor: on ? pl.color2 : "rgba(255,255,255,0.14)", boxShadow: on ? `0 0 26px -2px ${pl.color2}` : undefined }}>
                      <span aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" style={{ background: `linear-gradient(100deg, ${pl.color2}33, transparent 70%)`, boxShadow: `inset 0 0 0 1px ${pl.color2}88` }} />
                      <span aria-hidden className="relative grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, ${pl.color2}, ${pl.color})`, boxShadow: `0 0 16px -2px ${pl.color2}` }}>
                        <Icon size={17} className="text-white" />
                      </span>
                      <span className="relative min-w-0 flex-1">
                        <span className="block text-[0.95rem] font-semibold leading-tight">{p.title}</span>
                        <span className="block text-[0.82rem] text-white/65">{p.sub}</span>
                      </span>
                      <ChevronRight size={16} aria-hidden className="relative shrink-0 text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                    </button>
                  </motion.li>
                );
              })}
            </ul>
            <button type="button" onClick={skip} className="mt-3 w-full text-center text-sm text-white/55 underline-offset-4 hover:text-white hover:underline">Skip for now</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* the astronaut and its speech bubble */}
      <div
        role="complementary" aria-label="Cosmic Guide, your personal space companion"
        className="cosmic-guide absolute w-[var(--gw)] max-sm:!bottom-auto max-sm:!top-[88px] max-sm:!w-[84px] max-sm:!left-[calc(100%-56px)]"
        style={{
          left, bottom: y, translate: "-50% 0",
          transition: reduce ? "none" : `left ${ease}, bottom ${ease}`,
          animation: reduce ? undefined : "guide-enter 1.8s cubic-bezier(.22,.8,.2,1) both",
        }}
      >
        <AnimatePresence mode="wait">
          {!panelOpen && !(phone && quietFor === msgKey) && (
            <motion.div
              key={msgKey}
              initial={reduce ? false : { opacity: 0, y: 10, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduce ? undefined : { opacity: 0, y: -6, scale: 0.98 }} transition={{ duration: 0.3 }}
              className="pointer-events-auto absolute bottom-[calc(100%+4px)] right-[8%] w-[min(310px,calc(100vw-2.5rem))] max-sm:bottom-auto max-sm:left-auto max-sm:right-[calc(100%+6px)] max-sm:top-0 max-sm:w-[calc(100vw-132px)]"
            >
              <AutoHide on={phone && stage !== "chosen"} onDone={() => setQuietFor(msgKey)} />
              <div className={`relative rounded-3xl px-4 py-3 pr-10 text-[0.95rem] leading-snug ${glass}`}>
                <Typed key={msgKey} lines={lines} instant={reduce} />
                <button type="button" onClick={() => setReplay((n) => n + 1)} aria-label="Replay the message" title="Replay"
                  className="absolute right-2.5 top-2.5 grid h-6 w-6 place-items-center rounded-full text-white/60 transition-colors hover:bg-white/10 hover:text-white"><Volume2 size={14} /></button>

                {stage === "chosen" && path && (
                  <div className="mt-3 grid gap-2">
                    <button type="button" data-sound="primary" onClick={() => { onJourney(path); setPath(null); }}
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#6b7dff] to-[#9a6bff] px-4 py-2 text-[0.8rem] font-bold tracking-[0.14em] text-white shadow-[0_8px_26px_-8px_rgba(120,100,255,0.9)] transition-transform hover:scale-[1.03]">
                      EXPLORE MY JOURNEY <ArrowRight size={15} aria-hidden />
                    </button>
                    <div className="flex justify-between gap-2 text-[0.82rem] text-white/70">
                      <button type="button" onClick={changePath} className="underline-offset-4 hover:text-white hover:underline">Change my path</button>
                      <button type="button" onClick={() => { setPath(null); onAll(); }} className="underline-offset-4 hover:text-white hover:underline">Explore all planets</button>
                    </div>
                  </div>
                )}
                {stage !== "chosen" && canAsk && (
                  <button type="button" onClick={() => setAskOpen(true)} data-sound="open"
                    className="mt-2.5 inline-flex max-w-full items-center gap-1.5 rounded-full border border-cyan-200/35 bg-white/[0.07] px-3 py-1.5 text-left text-[0.8rem] font-semibold leading-tight text-cyan-100 transition-colors hover:bg-white/[0.15]">
                    {base === "discover" ? "Choose your path" : "Who do you want to become?"} <ChevronRight size={14} aria-hidden />
                  </button>
                )}
                {/* pointer toward the astronaut */}
                <span aria-hidden className="absolute -bottom-[7px] right-9 h-3.5 w-3.5 rotate-45 border-b border-r border-cyan-200/30 bg-[#0b0d24]/85 max-sm:-right-[7px] max-sm:bottom-auto max-sm:top-9 max-sm:border-b-0 max-sm:border-t" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="relative">
          <span aria-hidden className="pointer-events-none absolute inset-x-[-10%] inset-y-[14%] rounded-full bg-[radial-gradient(circle,rgba(143,107,255,0.45),rgba(54,200,255,0.18)_55%,transparent_72%)] blur-xl" />
          <button type="button" onClick={() => setReplay((n) => n + 1)} aria-label="Cosmic Guide: replay the message"
            className="pointer-events-auto relative block aspect-[0.55] w-full cursor-pointer focus-visible:outline-none">
            {webgl ? <span className="absolute inset-y-0 left-1/2 block w-[160%] -translate-x-1/2"><AstronautScene pose={POSE[stage]} still={reduce} /></span> : <span aria-hidden className="grid h-full w-full place-items-center text-6xl drop-shadow-[0_0_18px_rgba(143,107,255,0.8)]">🧑‍🚀</span>}
          </button>
          <button type="button" onClick={() => setHidden(true)} aria-label="Hide the Cosmic Guide" title="Hide the guide"
            className="pointer-events-auto absolute right-0 top-0 grid h-7 w-7 place-items-center rounded-full border border-white/20 bg-[#0b0d24]/60 text-white/80 backdrop-blur-md transition-colors hover:bg-white/15">
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
