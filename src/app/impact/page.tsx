"use client";
import { REPORTED_IMPACT } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { Hero3D } from "@/components/Hero3D";

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <li className="grid grid-cols-[8rem_1fr_3rem] items-center gap-3 text-sm">
      <span className="truncate text-muted">{label}</span>
      <span className="h-2 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-accent" style={{ width: `${Math.round((value / Math.max(1, max)) * 100)}%` }} /></span>
      <span className="text-right font-medium">{value}</span>
    </li>
  );
}

export default function ImpactPage() {
  const s = useStore();
  const byChapter = s.chapters.filter((c) => c.status === "active").map((c) => ({ label: c.city, value: s.profiles.filter((p) => p.chapter_id === c.id).length })).sort((a, b) => b.value - a.value);
  const kinds = Object.entries(s.events.reduce<Record<string, number>>((m, e) => ({ ...m, [e.kind]: (m[e.kind] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const top = [...s.profiles].sort((a, b) => b.xp - a.xp).slice(0, 5);
  const totalXp = s.profiles.reduce((n, p) => n + p.xp, 0);

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-12">
      <Hero3D variant="bubble" tint="#ff6a1a" tint2="#ffd9b8" />
      <h1 className="text-3xl font-bold">Impact</h1>
      <p className="mt-2 max-w-2xl text-muted">Transparent numbers, in two clearly separated layers: what InteractUp reports, and what this platform measures live.</p>

      <section className="card mt-8 p-6" aria-labelledby="reported">
        <h2 id="reported" className="text-sm font-semibold uppercase tracking-wide text-muted">Reported by InteractUp</h2>
        <dl className="mt-4 grid grid-cols-2 gap-6 md:grid-cols-4">
          {[["Students empowered", `${REPORTED_IMPACT.members.toLocaleString("en-IN")}+`], ["Premier colleges", `${REPORTED_IMPACT.colleges}+`], ["Showcases", `${REPORTED_IMPACT.showcases}+`], ["Initiatives", `${REPORTED_IMPACT.initiatives}+`]].map(([l, v]) => (
            <div key={l}><dd className="text-3xl font-extrabold">{v}</dd><dt className="text-sm text-muted">{l}</dt></div>
          ))}
        </dl>
      </section>

      <section className="mt-8" aria-labelledby="measured">
        <h2 id="measured" className="text-sm font-semibold uppercase tracking-wide text-muted">Measured live on this platform (demo data)</h2>
        <dl className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-4">
          {[["Members", s.profiles.length], ["Active chapters", s.chapters.filter((c) => c.status === "active").length], ["Events", s.events.length], ["Total XP earned", totalXp]].map(([l, v]) => (
            <div key={l as string} className="card p-4"><dd className="text-2xl font-extrabold">{(v as number).toLocaleString("en-IN")}</dd><dt className="text-sm text-muted">{l}</dt></div>
          ))}
        </dl>
      </section>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="card p-6" aria-labelledby="bychapter">
          <h2 id="bychapter" className="font-semibold">Members by chapter</h2>
          <ul className="mt-4 grid gap-3">{byChapter.map((b) => <Bar key={b.label} label={b.label} value={b.value} max={byChapter[0]?.value ?? 1} />)}</ul>
        </section>
        <section className="card p-6" aria-labelledby="kinds">
          <h2 id="kinds" className="font-semibold">Events by type</h2>
          <ul className="mt-4 grid gap-3">{kinds.map(([k, v]) => <Bar key={k} label={k} value={v} max={kinds[0]?.[1] ?? 1} />)}</ul>
          <h2 className="mt-8 font-semibold">Top members by XP</h2>
          <ol className="mt-3 grid gap-2 text-sm">{top.map((p, i) => <li key={p.id} className="flex justify-between"><span>{i + 1}. {p.full_name.split(" ")[0]} · {p.city}</span><span className="text-muted">{p.xp} XP</span></li>)}</ol>
        </section>
      </div>
    </div>
  );
}
