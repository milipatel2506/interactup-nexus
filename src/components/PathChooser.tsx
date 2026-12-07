"use client";
// "Choose your path" fork. Callers: src/app/page.tsx. Reads/writes the persona via src/lib/persona.ts.
import { motion } from "framer-motion";
import { Award, BarChart3, CalendarDays, Flag, Flame, Handshake, Mail, Map, Mic, Rocket, User, Users, type LucideIcon } from "lucide-react";
import { PERSONAS, choosePersona, usePersona, type IconKey } from "@/lib/persona";
import { Reveal } from "@/components/motion";

export const ICONS: Record<IconKey, LucideIcon> = {
  user: User, users: Users, mic: Mic, flame: Flame, award: Award, map: Map, flag: Flag,
  calendar: CalendarDays, chart: BarChart3, mail: Mail, rocket: Rocket, handshake: Handshake,
};

export function PathChooser() {
  const active = usePersona();
  return (
    <section aria-labelledby="path" className="mx-auto mt-16 max-w-7xl px-4">
      <Reveal>
        <p className="chip">Choose your path</p>
        <h2 id="path" className="mt-3 text-3xl font-bold sm:text-4xl">Who are you here as?</h2>
        <p className="mt-2 max-w-2xl text-muted">Pick one and the whole page rewrites itself for you. You can switch any time.</p>
      </Reveal>
      <div role="radiogroup" aria-label="Choose your path" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PERSONAS.map((p, i) => {
          const Icon = ICONS[p.icon];
          const on = active?.id === p.id;
          return (
            <Reveal key={p.id} delay={i * 0.07}>
              <motion.button
                role="radio"
                aria-checked={on}
                onClick={() => choosePersona(on ? null : p.id)}
                whileHover={{ y: -6 }}
                whileTap={{ scale: 0.98 }}
                className={`card block h-full w-full p-5 text-left ${on ? "!border-accent shadow-[0_0_40px_-12px_var(--accent)]" : ""}`}
              >
                <Icon className={on ? "text-accent-2" : "text-muted"} size={26} strokeWidth={1.6} />
                <p className="mt-4 font-semibold">{p.label}</p>
                <p className="mt-1 text-sm text-muted">{p.blurb}</p>
                <span className="mt-4 inline-block text-xs font-semibold text-accent-2">{on ? "Selected · tap to clear" : "Show me my path"}</span>
              </motion.button>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
