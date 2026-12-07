"use client";
// Chapter Launch Kit: a college gets a 90 day plan, roles, targets and a printable proposal, and can apply in one click.
// Linked from /atlas, Shell (More) and the college journey. Writes a pending chapter via actions.applyChapter.
import { useMemo, useState } from "react";
import { Flag, Printer } from "lucide-react";
import { FOCUSES, planChapter, type Focus } from "@/lib/launch";
import { PLANTABLE_CITIES } from "@/lib/geo";
import { actions, useStore } from "@/lib/store";
import { Reveal } from "@/components/motion";
import { Hero3D } from "@/components/Hero3D";

export default function LaunchPage() {
  const s = useStore();
  const [college, setCollege] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [students, setStudents] = useState(2000);
  const [focus, setFocus] = useState<Focus>("mixed");
  const [team, setTeam] = useState(5);
  const [msg, setMsg] = useState("");

  const ready = college.trim().length >= 3 && city !== "" && state.trim().length >= 2;
  const plan = useMemo(() => planChapter({ college: college.trim() || "your college", city: city || "your city", state: state.trim() || "your state", students, focus, team }), [college, city, state, students, focus, team]);
  const taken = s.chapters.some((c) => c.city === city);

  const apply = () => {
    if (!ready) { setMsg("Fill in your college, city and state first."); return; }
    actions.applyChapter({ name: `${city} Chapter`, college: college.trim(), city, state: state.trim() });
    setMsg(`Application submitted for ${college.trim()}. An admin will review it.`);
  };

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-12">
      <Hero3D variant="crystal" tint="#ff8a50" tint2="#ffe0c0" />
      <div className="print:hidden">
        <h1 className="text-3xl font-bold sm:text-5xl">Chapter Launch Kit</h1>
        <p className="mt-2 max-w-2xl text-muted">Tell us about your college. Get a 90 day plan, the roles you need, targets to aim for and a one page proposal for your administration.</p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <form className="card grid content-start gap-4 p-5 print:hidden" aria-label="About your college" onSubmit={(e) => e.preventDefault()}>
          <label className="grid gap-1 text-sm">College name<input className="input" value={college} onChange={(e) => setCollege(e.target.value)} placeholder="e.g. City Institute of Technology" /></label>
          <label className="grid gap-1 text-sm">City
            <select className="input" value={city} onChange={(e) => setCity(e.target.value)}><option value="">Choose a city</option>{PLANTABLE_CITIES.map((c) => <option key={c} value={c}>{c}</option>)}</select>
          </label>
          {taken && <p className="text-xs text-warn">A chapter already exists in {city}. You can still apply to add your campus.</p>}
          <label className="grid gap-1 text-sm">State<input className="input" value={state} onChange={(e) => setState(e.target.value)} /></label>
          <label className="grid gap-1 text-sm">Students on campus: <span className="font-semibold">{students.toLocaleString("en-IN")}</span>
            <input type="range" min={200} max={20000} step={100} value={students} onChange={(e) => setStudents(Number(e.target.value))} />
          </label>
          <label className="grid gap-1 text-sm">Core team size: <span className="font-semibold">{team}</span>
            <input type="range" min={3} max={6} value={team} onChange={(e) => setTeam(Number(e.target.value))} />
          </label>
          <fieldset>
            <legend className="text-sm">Main focus</legend>
            <div role="radiogroup" aria-label="Main focus" className="mt-2 grid gap-2">
              {FOCUSES.map((f) => <button key={f.id} type="button" role="radio" aria-checked={focus === f.id} onClick={() => setFocus(f.id)} className={`rounded-xl border px-3 py-2 text-left text-sm transition ${focus === f.id ? "border-accent bg-surface-2/60" : "border-line"}`}>{f.label}</button>)}
            </div>
          </fieldset>
          <div className="flex flex-wrap gap-3">
            <button className="btn btn-primary" onClick={apply}><Flag size={16} /> Submit chapter application</button>
            <button className="btn" onClick={() => window.print()}><Printer size={16} /> Print kit</button>
          </div>
          <p role="status" aria-live="polite" className="min-h-4 text-sm text-accent-2">{msg}</p>
        </form>

        <div className="grid content-start gap-5" aria-live="polite">
          <Reveal>
            <section className="card p-6 print:border-0 print:p-0" aria-labelledby="phases">
              <h2 id="phases" className="text-xl font-bold">Your 90 day plan{college.trim() ? ` for ${college.trim()}` : ""}</h2>
              <ol className="mt-4 grid gap-4">
                {plan.phases.map((p, i) => (
                  <li key={p.name} className="grid grid-cols-[2rem_1fr] gap-3">
                    <span className="grid h-8 w-8 place-items-center rounded-full border border-line text-sm font-bold">{i + 1}</span>
                    <div><p className="font-semibold">{p.name} <span className="text-sm font-normal text-muted">· {p.weeks}</span></p>
                      <ul className="mt-1 grid gap-1 text-sm text-muted">{p.actions.map((a) => <li key={a}>• {a}</li>)}</ul></div>
                  </li>
                ))}
              </ol>
            </section>
          </Reveal>

          <div className="grid gap-5 md:grid-cols-2">
            <section className="card p-6 print:border-0 print:p-0" aria-labelledby="roles">
              <h2 id="roles" className="font-semibold">Roles you need</h2>
              <ul className="mt-3 grid gap-2 text-sm">{plan.roles.map((r) => <li key={r.role}><span className="font-medium">{r.role}</span><span className="block text-muted">{r.owns}</span></li>)}</ul>
            </section>
            <section className="card p-6 print:border-0 print:p-0" aria-labelledby="targets">
              <h2 id="targets" className="font-semibold">Targets to aim for</h2>
              <ul className="mt-3 grid gap-2">{plan.targets.map((t) => <li key={t.label} className="flex items-baseline justify-between gap-3 text-sm"><span className="text-muted">{t.label}</span><span className="text-xl font-extrabold">{t.value.toLocaleString("en-IN")}</span></li>)}</ul>
              <p className="mt-3 text-xs text-muted">Goals scaled from your student count, not predictions.</p>
            </section>
          </div>

          <section className="card p-6 print:border-0 print:p-0" aria-labelledby="letter">
            <h2 id="letter" className="font-semibold">One page proposal for your administration</h2>
            <div className="mt-3 grid gap-3 text-sm">{plan.proposal.map((para) => <p key={para}>{para}</p>)}</div>
          </section>
        </div>
      </div>
    </div>
  );
}
