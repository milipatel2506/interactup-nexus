"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Flag, MapPin, Users } from "lucide-react";
import { PLANTABLE_CITIES } from "@/lib/geo";
import { actions, selectMe, useStore } from "@/lib/store";
import { GlassSearch, GlassTabs } from "@/components/glass";

const VIEWS = ["all", "active", "pending"] as const;

const Atlas = dynamic(() => import("@/components/Atlas"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse rounded-full bg-surface-2/40" aria-hidden />,
});

export default function AtlasPage() {
  const s = useStore();
  const me = selectMe(s);
  const [selected, setSelected] = useState<string | null>(null);
  const [msg, setMsg] = useState("");
  const [q, setQ] = useState("");
  const [view, setView] = useState<(typeof VIEWS)[number]>("all");
  const cities = useMemo(() => s.chapters.map((c) => ({ city: c.city, active: c.status === "active" })), [s.chapters]);
  const chapter = s.chapters.find((c) => c.city === selected);
  const members = chapter ? s.profiles.filter((p) => p.chapter_id === chapter.id).sort((a, b) => b.xp - a.xp) : [];
  const shown = s.chapters.filter((c) => (view === "all" || c.status === view) && (`${c.city} ${c.college} ${c.state}`).toLowerCase().includes(q.trim().toLowerCase()));
  const free = PLANTABLE_CITIES.filter((c) => !s.chapters.some((x) => x.city === c));

  const plant = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const f = new FormData(el);
    const city = String(f.get("city") ?? "");
    const college = String(f.get("college") ?? "").trim();
    const state = String(f.get("state") ?? "").trim();
    if (!city || college.length < 3 || state.length < 2) { setMsg("Choose a city and enter your college and state."); return; }
    actions.applyChapter({ name: `${city} Chapter`, college, city, state });
    setSelected(city);
    setMsg(`Flag planted in ${city}. An admin will review your application.`);
    el.reset();
  };

  return (
    <div className="mx-auto max-w-7xl overflow-x-clip px-4 py-12">
      <h1 className="text-3xl font-bold sm:text-5xl [[data-theme=light]_&]:!bg-none [[data-theme=light]_&]:!text-white [[data-theme=light]_&]:[text-shadow:0_2px_24px_rgba(20,30,90,0.55)]">The Living Atlas</h1>
      <p className="mt-2 max-w-2xl text-muted [[data-theme=light]_&]:!text-white [[data-theme=light]_&]:[text-shadow:0_1px_14px_rgba(20,30,90,0.6)]">Every chapter, connected. Tap a state on the map or pick a city from the list, meet its community, or plant a flag to bring InteractUp to your campus.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="relative mx-auto aspect-square w-full max-w-[780px] lg:-mt-28" role="img" aria-label="Interactive 3D map of India with InteractUp chapter pins. A searchable list of cities is available beside it.">
          <div className="absolute inset-0 -z-10 rounded-full opacity-50 blur-3xl" style={{ background: "radial-gradient(circle, var(--accent) 0%, transparent 65%)" }} />
          <div className="absolute inset-[-8%]"><Atlas cities={cities} selected={selected} interactive onSelect={setSelected} /></div>
        </div>

        <div className="grid content-start gap-5">
          <section className="card p-5" aria-labelledby="cities">
            <h2 id="cities" className="font-semibold">Find a chapter</h2>
            <div className="mt-3 grid gap-3">
              <GlassSearch value={q} onChange={setQ} placeholder="Search city, college or state" label="Search chapters" />
              <GlassTabs options={VIEWS} value={view} onChange={setView} label="Chapter status" />
            </div>
            <p className="mt-3 text-xs text-muted" aria-live="polite">{shown.length} of {s.chapters.length} chapters</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {shown.length === 0 && <li className="text-sm text-muted">No chapter matches. Plant the first flag below.</li>}
              {shown.map((c) => (
                <li key={c.id}>
                  <button className={`btn !py-1.5 text-sm ${selected === c.city ? "btn-primary" : ""}`} aria-pressed={selected === c.city} onClick={() => setSelected(selected === c.city ? null : c.city)}>
                    {c.city}{c.status === "pending" && <span className="chip !py-0">pending</span>}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="card min-h-48 p-5" aria-live="polite" aria-label="Chapter details">
            {chapter ? (
              <>
                <p className="flex items-center gap-2 text-sm text-muted"><MapPin size={14} /> {chapter.city}, {chapter.state}</p>
                <h2 className="mt-1 text-xl font-bold">{chapter.name}</h2>
                <p className="text-sm text-muted">{chapter.college}</p>
                <p className="mt-3 flex items-center gap-2 text-sm"><Users size={14} className="text-accent-2" /> {members.length} demo member{members.length === 1 ? "" : "s"}{chapter.status === "pending" && " · awaiting approval"}</p>
                <ol className="mt-3 grid gap-1 text-sm">
                  {members.slice(0, 3).map((m, i) => <li key={m.id} className="flex justify-between rounded-lg border border-line px-3 py-1.5"><span>{i + 1}. {m.full_name.split(" ")[0]}</span><span className="text-muted">{m.xp} XP</span></li>)}
                </ol>
                <div className="mt-4 flex flex-wrap gap-2">
                  {chapter.status === "active" && me && me.chapter_id !== chapter.id && <button className="btn btn-primary" onClick={() => setMsg(actions.joinChapter(chapter.id) ? `You are now part of ${chapter.name}.` : "Could not join that chapter.")}>Make this my chapter</button>}
                  {me?.chapter_id === chapter.id && <span className="chip">Your chapter</span>}
                  {!me && <Link href="/signin" className="btn btn-primary">Sign in to join</Link>}
                  <Link href="/events" className="btn">See events</Link>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">Select a state or city to zoom in and see its chapter, college and top members.</p>
            )}
          </section>

          <form onSubmit={plant} className="card grid gap-3 p-5" aria-label="Plant a flag">
            <h2 className="flex items-center gap-2 font-semibold"><Flag size={16} className="text-accent-3" /> Plant a flag for your college</h2>
            <select name="city" className="input" aria-label="City" defaultValue="">
              <option value="" disabled>Choose your city</option>
              {free.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input name="college" className="input" placeholder="College name" aria-label="College name" />
            <input name="state" className="input" placeholder="State" aria-label="State" />
            <button className="btn btn-primary justify-self-start">Submit chapter application</button>
          </form>
          <p role="status" aria-live="polite" className="min-h-5 text-sm text-accent-2">{msg}</p>
        </div>
      </div>
    </div>
  );
}
