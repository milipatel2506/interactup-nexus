"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Building2, Handshake, Megaphone, Users2 } from "lucide-react";
import { REPORTED_IMPACT } from "@/lib/seed";
import { levelFor } from "@/lib/engine";
import { actions, useStore } from "@/lib/store";
import { Hero3D } from "@/components/Hero3D";

const TIERS = [
  { name: "Community", pitch: "Logo on one event and a shout-out to the network.", perks: ["Event page logo", "Network announcement"] },
  { name: "Gold", pitch: "Own a competition or workshop series end to end.", perks: ["Named competition", "Judge a final", "Talent shortlist access"] },
  { name: "Platinum", pitch: "National summit partner with the widest reach.", perks: ["Summit title slot", "Dedicated pitch round", "Quarterly impact report"] },
];

export default function PartnersPage() {
  const s = useStore();
  const [form, setForm] = useState({ name: "", industry: "", contact_name: "", contact_email: "", message: "" });
  const [err, setErr] = useState("");
  const [ok, setOk] = useState(false);

  const active = s.partners.filter((p) => p.status === "active");
  const talent = [...s.profiles].filter((p) => p.role === "member").sort((a, b) => b.xp - a.xp).slice(0, 6);
  const attendances = s.registrations.filter((r) => r.status === "attended").length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.industry.trim()) return setErr("Company name and industry are required.");
    if (!/^\S+@\S+\.\S+$/.test(form.contact_email)) return setErr("Enter a valid work email so we can reply.");
    setErr("");
    actions.submitPartnerLead({ name: form.name.trim(), industry: form.industry.trim(), contact_name: form.contact_name.trim(), contact_email: form.contact_email.trim(), message: form.message.trim() });
    setForm({ name: "", industry: "", contact_name: "", contact_email: "", message: "" });
    setOk(true);
  };

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-12">
      <Hero3D variant="ring" tint="#c9ccd8" tint2="#7d89ff" />
      <h1 className="text-3xl font-bold">Partner with InteractUp</h1>
      <p className="mt-2 max-w-2xl text-muted">Reach ambitious students across India, back real programmes, and meet emerging talent early.</p>
      <Link href="/studio" className="btn btn-primary mt-5">Design a campaign in Sponsor Studio <ArrowRight size={16} /></Link>

      <section className="card mt-8 grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-4" aria-label="Reach">
        {[
          { icon: Users2, v: `${REPORTED_IMPACT.members.toLocaleString("en-IN")}+`, l: "students (reported by InteractUp)" },
          { icon: Building2, v: `${REPORTED_IMPACT.colleges}+`, l: "colleges (reported by InteractUp)" },
          { icon: Megaphone, v: `${REPORTED_IMPACT.showcases}+`, l: "showcases (reported by InteractUp)" },
          { icon: Handshake, v: String(active.length), l: "active partners in this demo" },
        ].map((x) => (
          <div key={x.l}><x.icon size={18} className="text-accent-2" /><p className="mt-2 text-2xl font-extrabold">{x.v}</p><p className="text-sm text-muted">{x.l}</p></div>
        ))}
      </section>

      <section className="mt-12" aria-labelledby="tiers">
        <h2 id="tiers" className="text-xl font-semibold">Ways to partner</h2>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {TIERS.map((t) => (
            <article key={t.name} className="card p-5">
              <h3 className="font-semibold">{t.name}</h3>
              <p className="mt-1 text-sm text-muted">{t.pitch}</p>
              <ul className="mt-3 grid gap-1 text-sm">{t.perks.map((p) => <li key={p}>• {p}</li>)}</ul>
              <p className="mt-3 text-xs text-muted">Pricing shared on request.</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-12 grid gap-6 md:grid-cols-2" aria-labelledby="live">
        <div className="card p-6">
          <h2 id="live" className="text-xl font-semibold">Live platform activity (demo data)</h2>
          <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div><dt className="text-muted">Demo members</dt><dd className="text-2xl font-bold">{s.profiles.length}</dd></div>
            <div><dt className="text-muted">Active chapters</dt><dd className="text-2xl font-bold">{s.chapters.filter((c) => c.status === "active").length}</dd></div>
            <div><dt className="text-muted">Events</dt><dd className="text-2xl font-bold">{s.events.length}</dd></div>
            <div><dt className="text-muted">Verified attendances</dt><dd className="text-2xl font-bold">{attendances}</dd></div>
          </dl>
        </div>
        <div className="card p-6">
          <h2 className="text-xl font-semibold">Emerging talent preview</h2>
          <p className="mt-1 text-xs text-muted">Privacy first: only first name, city and level are shown. Full profiles need member consent.</p>
          <ul className="mt-3 grid gap-2">
            {talent.map((p) => (
              <li key={p.id} className="flex items-center justify-between rounded-xl border border-line p-2.5 text-sm">
                <span>{p.full_name.split(" ")[0]} · {p.city}</span><span className="chip">Level {levelFor(p.xp).level}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="card mt-12 p-6" aria-labelledby="lead">
        <h2 id="lead" className="text-xl font-semibold">Start a conversation</h2>
        {ok ? (
          <p role="status" className="mt-4 text-good">Thanks. The partnerships team will get back to you by email.</p>
        ) : (
          <form onSubmit={submit} className="mt-5 grid gap-4 md:grid-cols-2" noValidate>
            {([["name", "Company"], ["industry", "Industry"], ["contact_name", "Your name"], ["contact_email", "Work email"]] as const).map(([k, label]) => (
              <label key={k} className="grid gap-1 text-sm">{label}
                <input className="input" type={k === "contact_email" ? "email" : "text"} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
              </label>
            ))}
            <label className="grid gap-1 text-sm md:col-span-2">What would you like to do together?
              <textarea className="input" rows={3} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
            </label>
            <div className="md:col-span-2">
              {err && <p role="alert" className="mb-2 text-sm text-bad">{err}</p>}
              <button className="btn btn-primary" type="submit">Send enquiry</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
