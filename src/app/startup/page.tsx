"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SKILLS, matchFounders } from "@/lib/content";
import { Hero3D } from "@/components/Hero3D";

export default function StartupPage() {
  const [offer, setOffer] = useState<string[]>([]);
  const [need, setNeed] = useState<string[]>([]);
  const toggle = (list: string[], set: (v: string[]) => void, s: string) => set(list.includes(s) ? list.filter((x) => x !== s) : [...list, s]);
  const matches = useMemo(() => matchFounders(offer, need).filter((m) => m.score > 0).slice(0, 4), [offer, need]);
  const ready = offer.length > 0 && need.length > 0;

  const picker = (label: string, list: string[], set: (v: string[]) => void) => (
    <fieldset>
      <legend className="text-sm font-medium">{label}</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {SKILLS.map((s) => <button key={s} type="button" aria-pressed={list.includes(s)} className={`btn !py-1 text-sm ${list.includes(s) ? "btn-primary" : ""}`} onClick={() => toggle(list, set, s)}>{s}</button>)}
      </div>
    </fieldset>
  );

  return (
    <div className="relative mx-auto max-w-5xl px-4 py-12">
      <Hero3D variant="cluster" tint="#8de6c9" tint2="#ffffff" />
      <h1 className="text-3xl font-bold">Find a co-founder</h1>
      <p className="mt-2 max-w-2xl text-muted">Pick the skills you bring and the skills you are missing. We match you with builders whose needs and strengths complete yours. Founders shown are demo profiles.</p>
      <div className="card mt-8 grid gap-6 p-6 md:grid-cols-2">
        {picker("I can offer", offer, setOffer)}
        {picker("I am looking for", need, setNeed)}
      </div>
      <section className="mt-6" aria-live="polite">
        {!ready ? <p className="text-sm text-muted">Choose at least one skill in each box to see matches.</p> : matches.length === 0 ? <p className="text-sm text-muted">No complementary founders yet. Try a different mix.</p> : (
          <ul className="grid gap-4 md:grid-cols-2">
            {matches.map(({ founder, score, reasons }) => (
              <li key={founder.id} className="card p-5">
                <div className="flex items-start justify-between"><div><p className="font-semibold">{founder.name} <span className="text-sm text-muted">· {founder.city}</span></p><p className="text-sm text-muted">{founder.idea}</p></div><span className="text-2xl font-extrabold">{score}%</span></div>
                <ul className="mt-3 grid gap-1 text-xs text-muted">{reasons.map((r) => <li key={r}>• {r}</li>)}</ul>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="nutrients" className="card mt-10 p-6">
        <h2 className="text-xl font-semibold">Mind Nutrients</h2>
        <p className="mt-2 text-sm text-muted">An invite-only weekly micro-sharing network. Each week one member shares a short, practical hard-skill lesson. Apply to be considered.</p>
        <Link href="/apply?kind=nutrients" className="btn btn-primary mt-4">Apply for Mind Nutrients</Link>
        <Link href="/apply?kind=cofounder" className="btn ml-2 mt-4">List me as a co-founder</Link>
      </section>
    </div>
  );
}
