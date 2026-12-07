"use client";
import { useMemo, useState } from "react";
import { GraduationCap, MapPin, Search, Trophy } from "lucide-react";
import { actions, useStore } from "@/lib/store";
import { Hero3D } from "@/components/Hero3D";

export default function ChaptersPage() {
  const s = useStore();
  const [q, setQ] = useState("");
  const [form, setForm] = useState({ name: "", college: "", city: "", state: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const rows = useMemo(() => {
    return s.chapters
      .map((c) => {
        const members = s.profiles.filter((p) => p.chapter_id === c.id);
        return { c, count: members.length, xp: members.reduce((n, p) => n + p.xp, 0) };
      })
      .filter(({ c }) => `${c.name} ${c.college} ${c.city} ${c.state}`.toLowerCase().includes(q.trim().toLowerCase()))
      .sort((a, b) => b.xp - a.xp);
  }, [s.chapters, s.profiles, q]);

  const active = rows.filter((r) => r.c.status === "active");
  const pending = rows.filter((r) => r.c.status === "pending");
  const maxXp = Math.max(1, ...active.map((r) => r.xp));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const { name, college, city, state } = form;
    if (!name.trim() || !college.trim() || !city.trim() || !state.trim()) return setErr("Please fill in every field.");
    setErr("");
    actions.applyChapter({ name: name.trim(), college: college.trim(), city: city.trim(), state: state.trim() });
    setForm({ name: "", college: "", city: "", state: "" });
    setMsg("Application received. The national team will review it.");
  };

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-12">
      <Hero3D variant="cluster" tint="#7f8cff" tint2="#bcd4ff" />
      <h1 className="text-3xl font-bold">Chapters & campuses</h1>
      <p className="mt-2 max-w-2xl text-muted">InteractUp lives on campuses. Find your chapter, see how your college ranks, or bring InteractUp to yours.</p>

      <div className="relative mt-6 max-w-md">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input className="input !pl-9" placeholder="Search by city, state or college" aria-label="Search chapters" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <section className="mt-8" aria-labelledby="board">
        <h2 id="board" className="flex items-center gap-2 text-xl font-semibold"><Trophy size={18} className="text-warn" /> Campus leaderboard</h2>
        <ol className="mt-4 grid gap-3 md:grid-cols-2">
          {active.map(({ c, count, xp }, i) => (
            <li key={c.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-muted">#{i + 1}</p>
                  <h3 className="font-semibold">{c.name}</h3>
                  <p className="mt-1 flex items-center gap-1 text-sm text-muted"><GraduationCap size={14} />{c.college}</p>
                  <p className="flex items-center gap-1 text-sm text-muted"><MapPin size={14} />{c.city}, {c.state}</p>
                </div>
                <div className="text-right"><p className="text-xl font-extrabold">{xp.toLocaleString("en-IN")}</p><p className="text-xs text-muted">{count} members · XP</p></div>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.round((xp / maxXp) * 100)}%` }} /></div>
            </li>
          ))}
          {active.length === 0 && <li className="text-muted">No chapters match your search.</li>}
        </ol>
        {pending.length > 0 && (
          <p className="mt-4 text-sm text-muted">Pending review: {pending.map((r) => r.c.name).join(", ")}</p>
        )}
      </section>

      <section className="card mt-12 p-6" aria-labelledby="apply">
        <h2 id="apply" className="text-xl font-semibold">Start a chapter at your college</h2>
        <p className="mt-1 text-sm text-muted">Free to start. You get an event toolkit, a campus leaderboard and national support.</p>
        <form onSubmit={submit} className="mt-5 grid gap-4 md:grid-cols-2" noValidate>
          {([["name", "Chapter name"], ["college", "College or institution"], ["city", "City"], ["state", "State"]] as const).map(([k, label]) => (
            <label key={k} className="grid gap-1 text-sm">{label}
              <input className="input" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            </label>
          ))}
          <div className="md:col-span-2">
            {err && <p role="alert" className="mb-2 text-sm text-bad">{err}</p>}
            <p role="status" aria-live="polite" className="mb-2 text-sm text-good">{msg}</p>
            <button className="btn btn-primary" type="submit">Submit application</button>
          </div>
        </form>
      </section>
    </div>
  );
}
