"use client";
// Sponsor Studio: brands design a campaign, see a transparent reach estimate, print it or send it as an enquiry.
// Linked from Shell (More) and /partners. Reads chapters and profiles; writes a partner lead via actions.submitPartnerLead.
import { useMemo, useState } from "react";
import { Printer, Send } from "lucide-react";
import { AUDIENCE_TAGS, DURATIONS, FORMATS, planCampaign, type CampaignFormat } from "@/lib/studio";
import { REPORTED_IMPACT } from "@/lib/seed";
import { actions, useStore } from "@/lib/store";
import { CountUp } from "@/components/motion";
import { Hero3D } from "@/components/Hero3D";

const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export default function StudioPage() {
  const s = useStore();
  const cityNames = useMemo(() => [...new Set(s.chapters.filter((c) => c.status === "active").map((c) => c.city))], [s.chapters]);
  const [cities, setCities] = useState<string[]>(["Mumbai", "Pune"]);
  const [audience, setAudience] = useState<string[]>(["startups", "tech"]);
  const [format, setFormat] = useState<CampaignFormat>("event");
  const [weeks, setWeeks] = useState<number>(8);
  const [budget, setBudget] = useState(200000);
  const [msg, setMsg] = useState("");

  const plan = useMemo(() => planCampaign({ cities, audience, format, weeks, budget }, s.profiles, s.chapters, REPORTED_IMPACT.members), [cities, audience, format, weeks, budget, s.profiles, s.chapters]);
  const fmt = FORMATS.find((f) => f.id === format)!;
  const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

  const send = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    const f = new FormData(el);
    const company = String(f.get("company") ?? "").trim();
    const name = String(f.get("name") ?? "").trim();
    const email = String(f.get("email") ?? "").trim();
    if (company.length < 2 || name.length < 2 || !/^\S+@\S+\.\S+$/.test(email)) { setMsg("Add your company, name and a valid email."); return; }
    actions.submitPartnerLead({
      name: company, industry: "Campaign Studio", contact_name: name, contact_email: email,
      message: `${fmt.label} · ${cities.join(", ") || "no cities"} · ${weeks} weeks · budget ${inr(budget)} · audience ${audience.join(", ") || "all"} · est. engaged ${plan.engaged.low}-${plan.engaged.high}`,
    });
    setMsg("Sent. Our partnerships team will see this campaign in the admin inbox.");
    el.reset();
  };

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-12">
      <Hero3D variant="crystal" tint="#7f8cff" tint2="#e0e4ff" />
      <div className="print:hidden">
        <h1 className="text-3xl font-bold sm:text-5xl">Sponsor Studio</h1>
        <p className="mt-2 max-w-2xl text-muted">Design a campaign, see who it could reach with the assumptions in plain sight, then print a proposal or send it to our team.</p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.15fr]">
        <div className="grid content-start gap-5 print:hidden">
          <fieldset className="card p-5">
            <legend className="px-1 font-semibold">1 · Where</legend>
            <div className="mt-2 flex flex-wrap gap-2">{cityNames.map((c) => <button key={c} type="button" aria-pressed={cities.includes(c)} className={`btn !py-1.5 text-sm ${cities.includes(c) ? "btn-primary" : ""}`} onClick={() => setCities(toggle(cities, c))}>{c}</button>)}</div>
          </fieldset>
          <fieldset className="card p-5">
            <legend className="px-1 font-semibold">2 · Who</legend>
            <div className="mt-2 flex flex-wrap gap-2">{AUDIENCE_TAGS.map((t) => <button key={t} type="button" aria-pressed={audience.includes(t)} className={`btn !py-1.5 text-sm ${audience.includes(t) ? "btn-primary" : ""}`} onClick={() => setAudience(toggle(audience, t))}>{t}</button>)}</div>
          </fieldset>
          <fieldset className="card p-5">
            <legend className="px-1 font-semibold">3 · How</legend>
            <div role="radiogroup" aria-label="Campaign format" className="mt-2 grid gap-2">
              {FORMATS.map((f) => (
                <button key={f.id} type="button" role="radio" aria-checked={format === f.id} onClick={() => setFormat(f.id)} className={`rounded-xl border p-3 text-left transition ${format === f.id ? "border-accent bg-surface-2/60" : "border-line"}`}>
                  <span className="font-medium">{f.label}</span><span className="block text-sm text-muted">{f.blurb}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1 text-sm">Duration
                <select className="input" value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>{DURATIONS.map((d) => <option key={d} value={d}>{d} weeks</option>)}</select>
              </label>
              <label className="grid gap-1 text-sm">Budget (₹)
                <input className="input" type="number" min={0} step={10000} value={budget} onChange={(e) => setBudget(Math.max(0, Number(e.target.value) || 0))} />
              </label>
            </div>
          </fieldset>
        </div>

        <article className="card p-6 print:border-0 print:p-0 print:shadow-none" aria-labelledby="prop" aria-live="polite">
          <p className="chip print:hidden">Live proposal</p>
          <h2 id="prop" className="mt-2 text-2xl font-bold">InteractUp × your brand: {fmt.label}</h2>
          <p className="mt-1 text-sm text-muted">{cities.length > 0 ? cities.join(", ") : "No city selected"} · {weeks} weeks · {audience.length > 0 ? audience.join(", ") : "all interests"}</p>

          <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-line p-3"><dd className="text-2xl font-extrabold"><CountUp to={plan.reachable} /></dd><dt className="text-xs text-muted">Reachable community</dt></div>
            <div className="rounded-xl border border-line p-3"><dd className="text-2xl font-extrabold">{plan.engaged.low.toLocaleString("en-IN")}–{plan.engaged.high.toLocaleString("en-IN")}</dd><dt className="text-xs text-muted">Projected engaged</dt></div>
            <div className="rounded-xl border border-line p-3"><dd className="text-2xl font-extrabold">{plan.costPerEngaged ? inr(plan.costPerEngaged) : "n/a"}</dd><dt className="text-xs text-muted">Cost per engaged person</dt></div>
          </dl>

          {plan.perCity.length > 0 && (
            <ul className="mt-5 grid gap-2" aria-label="Reach by city">
              {plan.perCity.map((c) => (
                <li key={c.city} className="text-sm">
                  <div className="flex justify-between"><span>{c.city}</span><span className="text-muted">{c.matching.toLocaleString("en-IN")} of {c.community.toLocaleString("en-IN")} match</span></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-[width] duration-700" style={{ width: `${c.community ? (c.matching / c.community) * 100 : 0}%` }} /></div>
                </li>
              ))}
            </ul>
          )}

          <h3 className="mt-6 font-semibold">What you get</h3>
          <ul className="mt-2 grid gap-1 text-sm">{plan.deliverables.map((d) => <li key={d}>• {d}</li>)}</ul>
          <h3 className="mt-5 font-semibold">Timeline</h3>
          <ol className="mt-2 grid gap-1 text-sm">{plan.timeline.map((t) => <li key={t.when}><span className="font-medium">{t.when}:</span> <span className="text-muted">{t.what}</span></li>)}</ol>
          <h3 className="mt-5 font-semibold">How we estimated this</h3>
          <ul className="mt-2 grid gap-1 text-xs text-muted">{plan.assumptions.map((a) => <li key={a}>• {a}</li>)}</ul>

          <div className="mt-6 flex flex-wrap gap-3 print:hidden">
            <button className="btn" onClick={() => window.print()}><Printer size={16} /> Print or save as PDF</button>
          </div>
          <form onSubmit={send} className="mt-5 grid gap-3 rounded-xl border border-line p-4 print:hidden" aria-label="Send this campaign">
            <p className="text-sm font-semibold">Send this campaign to our partnerships team</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <input name="company" className="input" placeholder="Company" aria-label="Company" />
              <input name="name" className="input" placeholder="Your name" aria-label="Your name" />
              <input name="email" type="email" className="input" placeholder="Work email" aria-label="Work email" />
            </div>
            <button className="btn btn-primary justify-self-start"><Send size={16} /> Send enquiry</button>
            <p role="status" className="min-h-4 text-sm text-accent-2">{msg}</p>
          </form>
        </article>
      </div>
    </div>
  );
}
