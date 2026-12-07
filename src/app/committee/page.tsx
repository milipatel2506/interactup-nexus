"use client";
import { useState } from "react";
import { COMMITTEE, TENURES } from "@/lib/content";
import { Hero3D } from "@/components/Hero3D";

export default function CommitteePage() {
  const [tenure, setTenure] = useState<string>(TENURES[0]);
  const [view, setView] = useState<"grid" | "orbit">("grid");
  const people = COMMITTEE.filter((c) => c.tenure === tenure);
  const initials = (n: string) => n.split(" ").map((w) => w[0]).join("");

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-12">
      <Hero3D variant="cluster" tint="#ffb347" tint2="#ffe2b0" />
      <h1 className="text-3xl font-bold">Committee</h1>
      <p className="mt-2 max-w-2xl text-muted">The volunteers who run InteractUp, by tenure. Names shown are demo placeholders.</p>
      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Tenure" className="flex gap-2">
          {TENURES.map((t) => <button key={t} role="tab" aria-selected={tenure === t} className={`btn ${tenure === t ? "btn-primary" : ""}`} onClick={() => setTenure(t)}>{t}</button>)}
        </div>
        <div className="ml-auto flex gap-2" role="group" aria-label="View">
          <button className={`btn ${view === "grid" ? "btn-primary" : ""}`} aria-pressed={view === "grid"} onClick={() => setView("grid")}>Grid</button>
          <button className={`btn ${view === "orbit" ? "btn-primary" : ""}`} aria-pressed={view === "orbit"} onClick={() => setView("orbit")}>Orbit</button>
        </div>
      </div>

      {view === "grid" ? (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {people.map((p) => (
            <li key={p.id} className="card p-5">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-surface-2 font-bold" aria-hidden>{initials(p.name)}</span>
              <p className="mt-3 font-semibold">{p.name}</p>
              <p className="text-sm text-accent-2">{p.role}</p>
              <p className="mt-2 text-sm text-muted">{p.bio}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 card relative mx-auto aspect-square w-full max-w-xl overflow-hidden" role="img" aria-label={`Orbit view of the ${tenure} committee`}>
          <div className="absolute left-1/2 top-1/2 grid h-24 w-24 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-center text-xs font-bold text-white">{tenure}<br />Committee</div>
          {people.map((p, i) => {
            const a = (i / people.length) * Math.PI * 2 - Math.PI / 2;
            return (
              <div key={p.id} className="absolute -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: `${50 + Math.cos(a) * 38}%`, top: `${50 + Math.sin(a) * 38}%` }}>
                <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-line bg-surface-2 text-sm font-bold">{initials(p.name)}</span>
                <p className="mt-1 text-xs font-medium">{p.name.split(" ")[0]}</p>
                <p className="text-xs text-muted">{p.role}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
