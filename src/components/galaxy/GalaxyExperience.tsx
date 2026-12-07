"use client";
// The Growth Universe home page: a pinned 3D galaxy with scroll-driven story chapters over it.
// Layout: one tall wrapper; inside it a sticky full-screen layer holds the canvas and the HUD (mini map, progress, return button,
// planet panel), and a content layer (intro, galaxy spacer, five chapters) scrolls over it. Content layers ignore the pointer
// except for their own buttons, so the canvas underneath stays interactive.
// Caller: src/app/page.tsx. Reads PLANETS and CHAPTERS from ./data; drives GalaxyScene through props. Local state only.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useInView, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import gsap from "gsap";
import { ArrowRight, Compass, X } from "lucide-react";
import { play } from "@/lib/sound";
import { CHAPTERS, PLANETS, type PlanetId } from "./data";
import { GalaxyFallback } from "./GalaxyFallback";
import { CosmicGuide } from "./CosmicGuide";

const GalaxyScene = dynamic(() => import("./GalaxyScene"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center bg-[#03040c]" role="status">
      <div className="grid justify-items-center gap-4">
        <span className="h-16 w-16 animate-pulse rounded-full bg-[radial-gradient(circle_at_35%_30%,#9fe9ff,#5b3df5_60%,#150f3a)] shadow-[0_0_60px_10px_rgba(110,90,255,0.5)]" />
        <span className="text-xs tracking-[0.35em] text-white/60">ENTERING THE UNIVERSE</span>
      </div>
    </div>
  ),
});

let webgl: boolean | null = null;
const hasWebGL = () => {
  if (webgl === null) {
    try { const c = document.createElement("canvas"); webgl = !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { webgl = false; }
  }
  return webgl;
};
const never = () => () => {};

// Heights in screens: intro 1, galaxy 1.6, five chapters. y (in screens) = scrollYProgress * (TOTAL - 1).
const GALAXY_H = 1.6;
const TOTAL = 1 + GALAXY_H + CHAPTERS.length;
const TICKS = ["Enter", "Galaxy", ...CHAPTERS.map((c) => c.title)];
const MAP_POS = PLANETS.map((p, i) => ({ id: p.id, r: 14 + i * 8.5, a: p.phase }));

// Subscribes to the day/night switch (the app flips data-theme on <html>).
function watchTheme(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

export function GalaxyExperience() {
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const warp = useRef({ v: 0 });
  const reduce = useReducedMotion() ?? false;
  const gl = useSyncExternalStore(never, hasWebGL, () => true);
  const light = useSyncExternalStore(watchTheme, () => document.documentElement.dataset.theme === "light", () => false);
  const active = useInView(stage, { margin: "200px" });
  const [mode, setMode] = useState<"intro" | "galaxy" | "story">("intro");
  const [chapter, setChapter] = useState(0);
  const [tick, setTick] = useState(0);
  const [selected, setSelected] = useState<PlanetId | null>(null);
  const [guide, setGuide] = useState<PlanetId | null>(null); // planet the Cosmic Guide is steering towards
  useEffect(() => {
    if (!selected) return;
    const stop = (e: Event) => e.preventDefault();
    const keys = (e: KeyboardEvent) => { if ([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "End", "Home"].includes(e.key) && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) e.preventDefault(); };
    window.addEventListener("wheel", stop, { passive: false });
    window.addEventListener("touchmove", stop, { passive: false });
    window.addEventListener("keydown", keys);
    return () => { window.removeEventListener("wheel", stop); window.removeEventListener("touchmove", stop); window.removeEventListener("keydown", keys); };
  }, [selected]);
  const [hovered, setHovered] = useState<PlanetId | null>(null);
  const [warping, setWarping] = useState(false);

  const { scrollYProgress } = useScroll({ target: wrap, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    const centre = p * (TOTAL - 1) + 0.5;
    setMode(centre < 1.0 ? "intro" : centre < 1 + GALAXY_H ? "galaxy" : "story");
    setChapter(Math.min(CHAPTERS.length - 1, Math.max(0, Math.floor(centre - 1 - GALAXY_H))));
    setTick(centre < 1.0 ? 0 : centre < 1 + GALAXY_H ? 1 : 2 + Math.min(CHAPTERS.length - 1, Math.floor(centre - 1 - GALAXY_H)));
  });

  const toGalaxy = useCallback((instant = false) => {
    document.getElementById("galaxy")?.scrollIntoView({ behavior: instant || reduce ? "auto" : "smooth", block: "start" });
  }, [reduce]);

  const select = useCallback((id: PlanetId | null) => {
    setSelected(id);
    if (id) { play("open"); if (mode === "intro") toGalaxy(); }
  }, [mode, toGalaxy]);

  const enter = () => {
    if (reduce || !gl) { toGalaxy(); return; }
    play("whoosh");
    setWarping(true);
    const setFlash = () => { if (flash.current) flash.current.style.opacity = String(Math.max(0, (warp.current.v - 0.55) / 0.45)); };
    gsap.to(warp.current, {
      v: 1, duration: 1.2, ease: "power2.in", onUpdate: setFlash,
      onComplete: () => {
        toGalaxy(true);
        gsap.to(warp.current, { v: 0, duration: 1.5, ease: "power3.out", delay: 0.08, onUpdate: setFlash, onComplete: () => setWarping(false) });
      },
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const ch = CHAPTERS[chapter];
  const sel = PLANETS.find((p) => p.id === selected) ?? null;
  const chapterPlanet = mode === "story" ? ch.planet : null;
  const guideOn = guide && !selected && (mode !== "story" || chapter === 0) ? guide : null;
  // Cosmic Guide: a chosen path highlights its planet (and brings the camera over); "explore my journey" scrolls to that planet's chapter
  const pickPath = (id: PlanetId | null) => { setGuide(id); if (id && mode === "intro") toGalaxy(); };
  const startJourney = (id: PlanetId) => {
    setGuide(null);
    const i = CHAPTERS.findIndex((c) => c.planet === id);
    if (i >= 0) document.getElementById(`story-${i}`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    else select(id);
  };
  const tint = mode === "story" ? ch.accent : "#3a1a8f";
  const showReturn = mode !== "intro" || !!selected;

  return (
    <div ref={wrap} className="galaxy-wrap relative bg-[#03040c] text-white" style={{ height: `${TOTAL * 100}vh` }}>
      {/* pinned layer: canvas + HUD */}
      <div ref={stage} className="galaxy-stage sticky top-0 z-0 h-screen w-full overflow-hidden" role="group" aria-label="Interactive 3D galaxy with six planets. The same six worlds are listed in the map buttons.">
        <div aria-hidden className="galaxy-aurora"><i className="gold-glow g1" /><i className="gold-glow g2" /><i className="gold-stars s1" /><i className="gold-stars s2" /><i className="gold-stars s3" /></div>
        {gl ? (
          <GalaxyScene light={light} guide={guideOn} mode={mode} selected={selected} hovered={hovered} chapterPlanet={chapterPlanet} chapterSide={chapter % 2 === 0 ? -1 : 1} chapterTint={tint} reduce={reduce} warp={warp} active={active} onHover={setHovered} onSelect={select} />
        ) : (
          <GalaxyFallback selected={selected} onHover={setHovered} onSelect={select} />
        )}
        <div ref={flash} aria-hidden className="pointer-events-none absolute inset-0 bg-white opacity-0" />
        {warping && <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle,transparent_30%,rgba(120,100,255,0.35)_100%)]" />}

        <div className="pointer-events-none absolute inset-0">
          {/* progress */}
          <ol aria-label="Journey progress" className="absolute right-3 top-1/2 hidden -translate-y-1/2 gap-3 sm:grid">
            {TICKS.map((t, i) => (
              <li key={t} title={t} className="flex items-center justify-end gap-2">
                <span className={`hidden text-[0.7rem] tracking-widest transition-opacity lg:block ${i === tick ? "opacity-90" : "opacity-0"}`}>{t.toUpperCase()}</span>
                <span className={`block rounded-full transition-all duration-500 ${i === tick ? "h-6 w-1.5 bg-white" : "h-1.5 w-1.5 bg-white/35"}`} aria-current={i === tick ? "step" : undefined} />
              </li>
            ))}
          </ol>

          {/* hint */}
          <AnimatePresence>
            {mode === "galaxy" && !selected && (
              <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="absolute bottom-24 left-1/2 -translate-x-1/2 whitespace-nowrap max-sm:hidden rounded-full border border-white/15 bg-black/30 px-4 py-2 text-sm text-white/80 backdrop-blur-md md:bottom-8">
                Drag to spin the galaxy. Click a planet to travel there.
              </motion.p>
            )}
          </AnimatePresence>

          {/* return + mini map */}
          <div className="absolute bottom-4 left-4 flex flex-col items-start gap-3">
            <AnimatePresence>
              {mode !== "intro" && !(selected && typeof window !== "undefined" && window.innerWidth < 768) && (
                <motion.nav aria-label="Galaxy map" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className={`pointer-events-auto relative h-[132px] w-[132px] origin-bottom-left rounded-full max-sm:scale-[0.78] ${mode === "story" ? "max-md:hidden" : ""} border border-white/15 bg-black/35 backdrop-blur-md`}>
                  <svg viewBox="-66 -66 132 132" className="absolute inset-0" aria-hidden>
                    {MAP_POS.map((m) => <circle key={m.id} r={m.r} fill="none" stroke="rgba(255,255,255,0.14)" />)}
                    <circle r="5" fill="#9b8cff" />
                  </svg>
                  {MAP_POS.map((m) => {
                    const p = PLANETS.find((x) => x.id === m.id)!;
                    const on = selected === m.id || hovered === m.id;
                    return (
                      <button
                        key={m.id}
                        aria-label={`${p.name}: ${p.tag}`}
                        aria-pressed={selected === m.id}
                        onMouseEnter={() => setHovered(m.id)}
                        onMouseLeave={() => setHovered(null)}
                        onFocus={() => setHovered(m.id)}
                        onBlur={() => setHovered(null)}
                        onClick={() => select(m.id)}
                        className="absolute grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
                        style={{ left: 66 + Math.cos(m.a) * m.r, top: 66 + Math.sin(m.a) * m.r }}
                      >
                        <span className={`block rounded-full transition-all ${on ? "h-3.5 w-3.5" : "h-2.5 w-2.5"}`} style={{ background: p.color2, boxShadow: on ? `0 0 14px 3px ${p.color2}` : `0 0 6px ${p.color2}` }} />
                      </button>
                    );
                  })}
                </motion.nav>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {showReturn && (
                <motion.button initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} data-sound="nav" onClick={() => (selected ? setSelected(null) : toGalaxy())} className={`btn pointer-events-auto !py-2 text-sm ${selected || mode === "story" ? "max-md:hidden" : ""}`}>
                  <Compass size={16} aria-hidden /> Return to Galaxy
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          {/* planet panel */}
          <AnimatePresence>
            {sel && (
              <motion.aside
                key={sel.id}
                role="dialog"
                aria-label={`${sel.name} world`}
                initial={{ opacity: 0, x: reduce ? 0 : 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: reduce ? 0 : 40 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-auto absolute inset-x-3 bottom-3 max-h-[46vh] overflow-auto rounded-[28px] border border-white/15 bg-[rgba(6,8,26,0.78)] p-4 backdrop-blur-2xl sm:max-h-[52vh] sm:bg-[rgba(6,8,26,0.62)] sm:p-5 md:inset-x-auto md:bottom-auto md:right-8 md:top-28 md:max-h-[calc(100vh-9rem)] md:w-[400px] md:p-7"
                style={{ boxShadow: `0 30px 90px -30px ${sel.color2}` }}
              >
                <button aria-label="Close and return to the galaxy" data-sound="close" onClick={() => setSelected(null)} className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-white/15 hover:bg-white/10"><X size={16} /></button>
                <p className="text-xs font-semibold tracking-[0.3em]" style={{ color: sel.color2 }}>WORLD {String(PLANETS.indexOf(sel) + 1).padStart(2, "0")}</p>
                <h2 className="display mt-1 text-4xl text-white sm:mt-2 sm:text-5xl">{sel.name}</h2>
                <p className="mt-1 text-sm text-white/70">{sel.tag}</p>
                <p className="mt-3 text-white/85 sm:mt-4">{sel.purpose}</p>
                <ul className="mt-3 flex flex-wrap gap-2 sm:mt-4 sm:grid">
                  {sel.items.map((it) => (
                    <li key={it} className="flex items-center gap-3 text-sm text-white/85 max-sm:rounded-full max-sm:border max-sm:border-white/15 max-sm:px-3 max-sm:py-1">
                      <span className="h-1.5 w-1.5 rounded-full max-sm:hidden" style={{ background: sel.color2, boxShadow: `0 0 8px ${sel.color2}` }} aria-hidden />{it}
                    </li>
                  ))}
                </ul>
                <Link href={sel.href} data-sound="primary" className="btn btn-primary mt-4 w-full justify-center !py-3 tracking-[0.12em] sm:mt-6">
                  EXPLORE THIS WORLD <ArrowRight size={16} aria-hidden />
                </Link>
                <button onClick={() => setSelected(null)} className="mt-3 w-full text-center text-sm text-white/60 underline-offset-4 hover:text-white hover:underline max-sm:hidden">Back to the galaxy</button>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* scrolling content layer */}
      <div className={`pointer-events-none relative z-10 -mt-[100vh] transition-opacity duration-500 ${selected ? "invisible opacity-0" : "opacity-100"}`}>
        <section aria-labelledby="hero" className="flex h-screen items-start px-5 pt-[22vh] sm:px-10 md:items-center md:pt-0">
          <div className="mx-auto w-full max-w-7xl">
            <motion.div style={{ opacity: warping ? 0 : 1 }} className="max-w-xl transition-opacity duration-300">
              <p className="text-[0.72rem] font-semibold tracking-[0.32em] text-white/65">INTERACTUP · THE GROWTH UNIVERSE</p>
              <h1 id="hero" className="mt-4 [[data-theme=light]_&]:!bg-none [[data-theme=light]_&]:!text-white !text-[clamp(2.3rem,5.2vw,4.4rem)] text-white [text-shadow:0_4px_40px_rgba(90,70,255,0.5)]">
                Your potential has no orbit. Create your own universe.
              </h1>
              <p className="mt-5 max-w-md text-base text-white/75 sm:text-lg">A universe of opportunities, connections and experiences designed to help you discover who you can become.</p>
              <p className="mt-3 text-sm font-semibold tracking-[0.28em] text-white/55">DISCOVER. CONNECT. BUILD. LEAD.</p>
              <div className="pointer-events-auto mt-8 flex flex-wrap gap-3">
                <button onClick={enter} data-sound="primary" className="btn btn-primary !px-6 !py-3.5 tracking-[0.14em]">ENTER THE UNIVERSE <ArrowRight size={16} aria-hidden /></button>
                <button onClick={() => document.getElementById("story-0")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth" })} className="btn !px-6 !py-3.5 tracking-[0.14em]">EXPLORE YOUR POSSIBILITIES</button>
              </div>
            </motion.div>
          </div>
        </section>

        <section id="galaxy" aria-label="The six worlds" style={{ height: `${GALAXY_H * 100}vh` }}>
          <div className="sticky top-28 mx-auto max-w-7xl px-5 sm:px-10">
            <motion.div animate={{ opacity: selected ? 0 : 1 }} transition={{ duration: 0.4 }} className="max-w-md">
              <p className="text-[0.72rem] font-semibold tracking-[0.32em] text-white/60">SIX WORLDS · ONE UNIVERSE</p>
              <h2 className="display mt-2 text-4xl text-white sm:text-5xl">Pick a planet.</h2>
              <p className="mt-2 text-white/70 max-sm:hidden">Voice, Connect, Achieve, Build, Explore and Lead. Each one is a way to grow, and each one is a real part of InteractUp.</p>
            </motion.div>
          </div>
        </section>

        {CHAPTERS.map((c, i) => {
          const right = i % 2 === 1;
          const chips = c.planet ? PLANETS.find((p) => p.id === c.planet)?.items.slice(0, 3) : ["Strengths", "Interests", "Goals"];
          return (
            <section key={c.n} id={`story-${i}`} aria-labelledby={`ch-${i}`} className="flex h-screen items-end px-5 pb-10 sm:px-10 md:items-center md:pb-0">
              <div className={`mx-auto flex w-full max-w-7xl ${right ? "justify-end" : ""}`}>
                <motion.div
                  initial={reduce ? false : { opacity: 0, y: 36 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ margin: "-25% 0px -25% 0px" }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-auto relative max-w-md overflow-hidden rounded-[30px] border border-white/15 bg-[rgba(6,8,26,0.5)] p-6 backdrop-blur-xl sm:p-8"
                  style={{ boxShadow: `0 30px 90px -40px ${c.accent}` }}
                >
                  <span aria-hidden className="display pointer-events-none absolute -right-2 -top-6 text-[8rem] leading-none text-white/[0.05]">{c.n}</span>
                  <p className="relative text-xs font-semibold tracking-[0.3em]" style={{ color: c.accent }}>CHAPTER {c.n} · {c.title.toUpperCase()}</p>
                  <h2 id={`ch-${i}`} className="display relative mt-3 text-3xl text-white sm:text-[2.6rem]">{c.headline}</h2>
                  <p className="relative mt-3 text-white/78">{c.body}</p>
                  <ul className="relative mt-4 flex flex-wrap gap-2" aria-label="Highlights">
                    {chips?.map((x) => <li key={x} className="rounded-full border border-white/20 px-3 py-1 text-xs text-white/85">{x}</li>)}
                  </ul>
                  <div className="relative mt-6 flex flex-wrap gap-3">
                    <Link href={c.cta.href} data-sound="primary" className="btn btn-primary !py-2.5">{c.cta.label} <ArrowRight size={15} aria-hidden /></Link>
                    {c.cta2 && <Link href={c.cta2.href} className="btn !py-2.5">{c.cta2.label}</Link>}
                  </div>
                </motion.div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Cosmic Guide: its own layer above the scrolling content, so chapter text and headings can never paint over the bubble */}
      {active && (
        <div className="pointer-events-none fixed inset-0 z-40">
          <CosmicGuide mode={mode} selected={selected} chapterPlanet={chapterPlanet} chapterSide={chapter % 2 === 0 ? -1 : 1} reduce={reduce} webgl={gl} onPick={pickPath} onJourney={startJourney} onAll={() => { setGuide(null); toGalaxy(); }} />
        </div>
      )}
    </div>
  );
}
