"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { ArrowRight, CalendarDays, HeartHandshake, Map, Mic, Rocket, Trophy, Users } from "lucide-react";
import { REPORTED_IMPACT } from "@/lib/seed";
import { selectMe, useStore } from "@/lib/store";
import { PERSONAS, usePersona, type Persona } from "@/lib/persona";
import { CountUp, Reveal, Tilt, WordReveal } from "@/components/motion";
import { ICONS, PathChooser } from "@/components/PathChooser";
import { Hero3D } from "@/components/Hero3D";
import { LiquidLogo } from "@/components/LiquidLogo";

const Atlas = dynamic(() => import("@/components/Atlas"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-full bg-surface-2/40" aria-hidden />,
});

const PILLARS = [
  { icon: Mic, title: "Fearless expression", body: "Impromptu debates and certified fluency batches that turn stage fear into stage presence." },
  { icon: HeartHandshake, title: "Wellness & real bonds", body: "Curated circles of 10-12 peers. Strangers become support systems." },
  { icon: Rocket, title: "Build together", body: "Pitch ideas, find co-founders, join startup projects with students across India." },
  { icon: Trophy, title: "Streaks that stick", body: "Daily check-ins, XP, badges and shareable certificates. Growth you can see." },
];

function Journey({ persona }: { persona: Persona }) {
  const ref = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState(0);
  const steps = persona.journey;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (v) => setPicked(Math.min(steps.length - 1, Math.max(0, Math.floor(v * steps.length)))));
  const fill = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  const active = Math.min(picked, steps.length - 1);
  const step = steps[active];
  const Icon = ICONS[step.icon];

  return (
    <section ref={ref} aria-labelledby="journey" className="relative mt-24 h-[300vh]">
      <div className="sticky top-0 flex h-screen items-center">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 lg:grid-cols-2">
          <div>
            <p className="chip">The journey · {persona.label}</p>
            <h2 id="journey" className="mt-3 text-3xl font-bold sm:text-5xl">{persona.journeyTitle}</h2>
            <ol className="mt-8 grid gap-2">
              {steps.map((j, i) => (
                <li key={j.title}>
                  <button onClick={() => setPicked(i)} aria-current={i === active ? "step" : undefined} className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${i === active ? "border-accent bg-surface-2/60 text-fg" : "border-transparent text-muted hover:text-fg"}`}>
                    <span className="grid h-8 w-8 place-items-center rounded-full border border-line text-sm font-bold">{i + 1}</span>
                    <span className="font-medium">{j.title}</span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="mt-6 h-1 overflow-hidden rounded-full bg-surface-2" aria-hidden><motion.div style={{ width: fill }} className="h-full bg-gradient-to-r from-accent to-accent-2" /></div>
          </div>
          <div className="card relative overflow-hidden p-8" aria-live="polite">
            <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full opacity-40 blur-3xl" style={{ background: "radial-gradient(circle, var(--accent-2), transparent 70%)" }} aria-hidden />
            <motion.div key={`${persona.id}-${active}`} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
              <Icon className="text-accent-2" size={44} strokeWidth={1.5} />
              <h3 className="mt-5 text-2xl font-bold">{step.title}</h3>
              <p className="mt-3 text-muted">{step.body}</p>
              <Link href={step.href} className="btn btn-primary mt-6">{step.cta} <ArrowRight size={16} /></Link>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function ClassicHome() {
  const s = useStore();
  const me = selectMe(s);
  const chosen = usePersona();
  const persona = chosen ?? PERSONAS[0];
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const globeY = useTransform(scrollYProgress, [0, 1], [0, 90]);
  const textY = useTransform(scrollYProgress, [0, 1], [0, -40]);
  const cities = s.chapters.map((c) => ({ city: c.city, active: c.status === "active" }));
  const stats = [
    { label: "Students empowered", to: REPORTED_IMPACT.members },
    { label: "Premier colleges", to: REPORTED_IMPACT.colleges },
    { label: "Showcases hosted", to: REPORTED_IMPACT.showcases },
    { label: "Active initiatives", to: REPORTED_IMPACT.initiatives },
  ];
  const next = s.events.find((e) => e.id === "e-1") ?? s.events[0];
  const pinned = s.announcements.find((a) => a.pinned);
  const ticker = [...cities, ...cities];
  const primary = persona.id === "student" && me ? { label: "Find your circle", href: "/circles" } : persona.primary;

  return (
    <>
      <section ref={heroRef} className="relative overflow-hidden">
        {/* frosted bokeh, as in the reference hero */}
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-[1]">
          {[["8%", "18%", 120, 0], ["46%", "8%", 70, 1.2], ["58%", "78%", 150, 2.4], ["92%", "30%", 90, 0.6], ["30%", "88%", 60, 1.8]].map(([x, y, d, t], i) => (
            <span key={i} className="bokeh" style={{ left: x as string, top: y as string, width: d as number, height: d as number, animationDelay: `${t}s` }} />
          ))}
        </div>
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-8 lg:grid-cols-[1.15fr_1fr] lg:py-10">
          <motion.div style={{ y: textY }} className="glass-bar relative z-10 !rounded-[40px] p-6 sm:p-8 lg:p-10">
            {pinned && (
              <Link href="/atlas" className="chip mb-5 hover:text-fg">New · {pinned.title} <ArrowRight size={11} className="ml-1" /></Link>
            )}
            <h1 className="!text-[clamp(2.2rem,3.6vw,3.3rem)] leading-[1.04]" aria-label="You don't have to be great to start. You have to start to be great.">
              <WordReveal parts={[{ text: "You don't have to be great to start." }, { text: "You have to start to be great.", gradient: true }]} />
            </h1>
            <Reveal delay={0.9} y={16}>
              <AnimatePresence mode="wait">
                <motion.p key={persona.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }} className="mt-4 max-w-xl text-base text-muted">
                  InteractUp is India&apos;s free youth community for public speaking, leadership and wellness. {persona.sub}
                </motion.p>
              </AnimatePresence>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link href={primary.href} className="btn btn-primary">{primary.label} <ArrowRight size={16} /></Link>
                <Link href={persona.secondary.href} className="btn"><CalendarDays size={16} /> {persona.secondary.label}</Link>
                <Link href="/atlas" className="btn"><Map size={16} /> Explore the Atlas</Link>
              </div>
              <ul className="mt-6 grid grid-cols-2 gap-3 border-t border-[var(--glass-line)] pt-5 sm:grid-cols-4" aria-label="What you get">
                {[
                  { icon: Mic, t: "Speak boldly", d: "30s booth" },
                  { icon: HeartHandshake, t: "Real circles", d: "10-12 peers" },
                  { icon: Rocket, t: "Build", d: "Co-founders" },
                  { icon: Trophy, t: "Streaks", d: "XP, badges" },
                ].map((f) => (
                  <li key={f.t} className="flex items-center gap-2.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-2xl border border-[var(--glass-line)] bg-[var(--glass-hi)] text-accent-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]"><f.icon size={18} /></span>
                    <span className="text-xs leading-tight"><span className="block whitespace-nowrap font-semibold">{f.t}</span><span className="text-muted">{f.d}</span></span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-xs text-muted">{s.chapters.length} demo chapters live on the Atlas · {s.profiles.length} demo members{chosen ? ` · viewing as ${chosen.label.toLowerCase()}` : ""}</p>
            </Reveal>
          </motion.div>
          <motion.div style={{ y: globeY }} className="relative mx-auto aspect-square w-full max-w-[520px]" role="img" aria-label="A glowing map of India with pulsing chapter pins and arcs linking InteractUp chapters. Drag to turn it all the way around.">
            <div className="orbit" aria-hidden /><div className="orbit orbit-2" aria-hidden />
            <div className="absolute inset-0 -z-10 rounded-full opacity-60 blur-3xl" style={{ background: "radial-gradient(circle, var(--accent) 0%, transparent 65%)" }} />
            <div className="absolute inset-[-12%] [&_canvas]:cursor-grab [&_canvas]:active:cursor-grabbing [&_canvas]:[touch-action:pan-y] md:[&_canvas]:[touch-action:none]"><Atlas cities={cities} hoverOnly spin /></div>
            {next && (
              <Link href="/events" className="glass-bar absolute -left-2 top-4 z-10 hidden max-w-[210px] !rounded-3xl p-3.5 text-left transition hover:-translate-y-0.5 sm:block">
                <span className="text-xs font-semibold uppercase tracking-wider text-accent-2">Next up</span>
                <span className="mt-1 block text-sm font-semibold leading-snug">{next.title}</span>
                <span className="mt-1 flex items-center gap-1 text-xs text-muted">Reserve a spot <ArrowRight size={11} /></span>
              </Link>
            )}
            <Link href="/atlas" className="glass-bar absolute -right-2 bottom-8 z-10 hidden !rounded-3xl p-3.5 transition hover:-translate-y-0.5 sm:block">
              <span className="block text-2xl font-extrabold leading-none"><CountUp to={s.chapters.length} /></span>
              <span className="mt-1 block text-xs text-muted">chapters on the Atlas</span>
            </Link>
          </motion.div>
        </div>
      </section>

      <section aria-label="Chapter cities" className="overflow-hidden border-y border-line/60 py-4 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <div className="marquee flex w-max gap-10 text-sm text-muted" aria-hidden>
          {ticker.map((c, i) => <span key={`${c.city}-${i}`} className="flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${c.active ? "bg-accent-2" : "bg-muted"}`} />{c.city}</span>)}
        </div>
      </section>

      <PathChooser />

      <section aria-label="Impact" className="mx-auto mt-16 max-w-7xl px-4">
        <Reveal>
          <div className="card grid grid-cols-2 gap-6 p-6 md:grid-cols-4">
            {stats.map((x) => (
              <div key={x.label}><p className="text-3xl font-extrabold sm:text-4xl"><CountUp to={x.to} suffix="+" /></p><p className="text-sm text-muted">{x.label}</p></div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Figures reported by InteractUp.</p>
        </Reveal>
      </section>

      <Journey persona={persona} />

      <section className="mx-auto mt-10 max-w-7xl px-4" aria-labelledby="pillars">
        <Reveal>
          <h2 id="pillars" className="text-3xl font-bold sm:text-4xl">One home for growth, not ten forms</h2>
          <p className="mt-2 max-w-2xl text-muted">Everything that used to live across WhatsApp groups and forms is now one connected platform.</p>
        </Reveal>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08}>
              <Tilt className="h-full">
                <article className="card h-full p-5">
                  <p.icon className="text-accent-2" size={22} />
                  <h3 className="mt-3 font-semibold">{p.title}</h3>
                  <p className="mt-1 text-sm text-muted">{p.body}</p>
                </article>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </section>

      {next && (
        <section className="mx-auto mt-20 max-w-7xl px-4" aria-labelledby="next">
          <Reveal>
            <div className="card flex flex-col items-start justify-between gap-4 p-6 md:flex-row md:items-center">
              <div>
                <p className="chip">Next up</p>
                <h2 id="next" className="mt-2 text-2xl font-bold">{next.title}</h2>
                <p className="mt-1 max-w-xl text-sm text-muted">{next.description}</p>
              </div>
              <Link href="/events" className="btn btn-primary">Reserve your spot <ArrowRight size={16} /></Link>
            </div>
          </Reveal>
        </section>
      )}

      <section className="mx-auto mt-20 grid max-w-7xl gap-5 px-4 md:grid-cols-3" aria-label="Who it's for">
        {[
          { to: "/passport", t: "For students", d: "Your passport, streaks, circles and certificates." },
          { to: "/atlas", t: "For colleges", d: "Plant a flag, launch a chapter and track your campus leaderboard." },
          { to: "/partners", t: "For brands & partners", d: "Sponsor events, see live impact, meet emerging talent." },
        ].map((c, i) => (
          <Reveal key={c.to} delay={i * 0.08}>
            <Link href={c.to} className="card group block p-6 transition hover:-translate-y-1">
              <Users className="text-accent-2" size={20} />
              <h3 className="mt-2 text-lg font-semibold">{c.t}</h3>
              <p className="mt-1 text-sm text-muted">{c.d}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm text-accent-2">Explore <ArrowRight size={14} className="transition group-hover:translate-x-1" /></span>
            </Link>
          </Reveal>
        ))}
      </section>

      <section className="relative mx-auto mt-24 mb-10 max-w-7xl px-4" aria-labelledby="start">
        <Reveal>
          <div className="glass-bar relative grid items-center gap-6 overflow-hidden !rounded-[36px] p-8 md:grid-cols-[1fr_auto_1fr] md:p-12">
            <div>
              <p className="chip">Start today</p>
              <h2 id="start" className="mt-3 text-3xl sm:text-5xl">Be great <em>at</em> starting.</h2>
              <p className="mt-3 max-w-md text-muted">Join free. Your passport, streak and first circle are ready in under a minute.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={me ? "/passport" : "/signin"} className="btn btn-primary">{me ? "Open your passport" : "Join free"} <ArrowRight size={16} /></Link>
                <Link href="/events" className="btn">See events</Link>
              </div>
            </div>
            <div className="mx-auto"><LiquidLogo size={190} speed={0.5} /></div>
            <div className="relative hidden aspect-square w-full max-w-[320px] justify-self-end md:block">
              <Hero3D variant="ring" tint="#6670ff" tint2="#bcd4ff" className="!absolute !inset-0 !top-0 !z-0 !block !w-full" />
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
