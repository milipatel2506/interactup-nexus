"use client";
// "Choose Your Orbit": four audience portals. Picking one reveals a personalised pathway of real links.
// Caller: src/app/page.tsx. Reads AUDIENCES from ./data. Local state only (which portal is open).
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Briefcase, Building2, GraduationCap, Rocket } from "lucide-react";
import { AUDIENCES, type Audience } from "./data";

const ICON: Record<Audience["id"], typeof Rocket> = { students: GraduationCap, colleges: Building2, companies: Briefcase, founders: Rocket };

export function ChooseOrbit() {
  const [open, setOpen] = useState<Audience["id"] | null>(null);
  const reduce = useReducedMotion();
  const current = AUDIENCES.find((a) => a.id === open) ?? null;
  return (
    <section aria-labelledby="orbit" className="relative bg-gradient-to-b from-[#03040c] via-[#070a22] to-transparent px-4 pb-28 pt-24 text-white">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-semibold tracking-[0.3em] text-white/60">STEP INTO YOUR PATH</p>
        <h2 id="orbit" className="display mt-3 text-4xl sm:text-6xl">Choose your orbit</h2>
        <p className="mt-3 max-w-xl text-white/70">Four ways into the same universe. Pick the one that sounds like you and the page rewrites itself into a path.</p>

        <div role="radiogroup" aria-label="Who are you here as?" className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {AUDIENCES.map((a) => {
            const Icon = ICON[a.id];
            const on = open === a.id;
            return (
              <button
                key={a.id}
                role="radio"
                aria-checked={on}
                data-sound="open"
                onClick={() => setOpen(on ? null : a.id)}
                className="group grid justify-items-center gap-4 text-center focus-visible:outline-none"
              >
                <span className="relative grid h-36 w-36 place-items-center sm:h-44 sm:w-44">
                  <span className="portal-ring absolute inset-0 rounded-full" style={{ ["--c" as string]: a.color, animationPlayState: on || !reduce ? "running" : "paused" }} aria-hidden />
                  <span className="absolute inset-[7px] rounded-full bg-[#05061a]" aria-hidden />
                  <span className="absolute inset-[7px] rounded-full opacity-70 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" style={{ background: `radial-gradient(circle at 50% 38%, ${a.color}55, transparent 68%)` }} aria-hidden />
                  <Icon size={38} className="relative transition-transform duration-500 group-hover:scale-110" style={{ color: a.color }} aria-hidden />
                  {on && <span className="absolute -bottom-1 rounded-full bg-white px-2.5 py-0.5 text-[0.7rem] font-bold tracking-widest text-black">SELECTED</span>}
                </span>
                <span>
                  <span className="block text-sm font-bold tracking-[0.2em]">{a.name}</span>
                  <span className="mt-1.5 block max-w-[15rem] text-sm text-white/65">{a.line}</span>
                </span>
              </button>
            );
          })}
        </div>

        <div aria-live="polite" className="mt-12 min-h-[3rem]">
          <AnimatePresence mode="wait">
            {current ? (
              <motion.div
                key={current.id}
                initial={reduce ? false : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduce ? undefined : { opacity: 0, y: -10 }}
                transition={{ duration: 0.35 }}
                className="rounded-[32px] border border-white/15 bg-white/[0.06] p-6 backdrop-blur-xl sm:p-8"
                style={{ boxShadow: `0 30px 80px -40px ${current.color}` }}
              >
                <p className="text-xs font-semibold tracking-[0.3em]" style={{ color: current.color }}>YOUR PATHWAY · {current.name}</p>
                <ol className="mt-5 grid gap-3 sm:grid-cols-2">
                  {current.path.map((s, i) => (
                    <li key={s.href + s.label}>
                      <Link href={s.href} className="group/step flex items-center gap-4 rounded-2xl border border-white/10 bg-black/20 p-4 transition-colors hover:border-white/35 hover:bg-white/[0.08] focus-visible:border-white/50">
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-bold text-black" style={{ background: current.color }}>{i + 1}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{s.label}</span>
                          <span className="block text-sm text-white/65">{s.note}</span>
                        </span>
                        <ArrowRight size={18} className="shrink-0 opacity-50 transition-transform group-hover/step:translate-x-1 group-hover/step:opacity-100" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ol>
              </motion.div>
            ) : (
              <p className="text-white/55">Select a portal to see your pathway.</p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
