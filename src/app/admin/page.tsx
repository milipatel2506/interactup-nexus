"use client";
import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Lock } from "lucide-react";
import { actions, selectMe, useStore } from "@/lib/store";
import type { EventKind, EventMode } from "@/lib/types";
import { TeamAdmin } from "@/components/TeamAdmin";
import { Hero3D } from "@/components/Hero3D";
import { CountUp } from "@/components/motion";

const KINDS: EventKind[] = ["debate", "workshop", "challenge", "circle", "webinar", "summit"];
const MODES: EventMode[] = ["online", "in_person", "hybrid"];

export default function AdminPage() {
  const s = useStore();
  const me = selectMe(s);
  const [ev, setEv] = useState({ title: "", kind: "workshop" as EventKind, description: "", date: "", mode: "online" as EventMode, venue: "", capacity: "100", xp_reward: "60" });
  const [ann, setAnn] = useState({ title: "", body: "" });
  const [msg, setMsg] = useState("");

  if (me?.role !== "admin") {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <Lock className="mx-auto text-muted" size={36} />
        <h1 className="mt-4 text-2xl font-bold">Admins only</h1>
        <p className="mt-2 text-muted">This console is protected. In the demo, choose &ldquo;Try as Admin&rdquo; on the sign-in page.</p>
        <Link href="/signin" className="btn btn-primary mt-6">Go to sign in</Link>
      </div>
    );
  }

  const memberName = (id: string) => s.profiles.find((p) => p.id === id)?.full_name ?? "Member";
  const evTitle = (id: string) => s.events.find((e) => e.id === id)?.title ?? "Event";
  const pendingRegs = s.registrations.filter((r) => r.status === "registered");
  const pendingChapters = s.chapters.filter((c) => c.status === "pending");
  const leads = s.partners.filter((p) => p.status === "lead");

  const createEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ev.title.trim() || !ev.description.trim() || !ev.date) return setMsg("Title, description and date are required.");
    const when = new Date(ev.date);
    if (Number.isNaN(when.getTime())) return setMsg("Enter a valid date.");
    actions.createEvent({ title: ev.title.trim(), kind: ev.kind, description: ev.description.trim(), starts_at: when.toISOString(), mode: ev.mode, venue: ev.venue.trim() || null, capacity: Number(ev.capacity) > 0 ? Number(ev.capacity) : null, xp_reward: Math.max(0, Number(ev.xp_reward) || 0) });
    setEv({ ...ev, title: "", description: "", date: "", venue: "" });
    setMsg("Event published.");
  };

  const post = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ann.title.trim() || !ann.body.trim()) return setMsg("Announcement needs a title and a message.");
    actions.postAnnouncement(ann.title.trim(), ann.body.trim());
    setAnn({ title: "", body: "" });
    setMsg("Announcement posted.");
  };

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-12">
      <Hero3D variant="cluster" tint="#ffb347" tint2="#ffe2b0" />
      <h1 className="text-3xl font-bold">Admin console</h1>
      <p className="mt-1 text-sm text-muted">Command centre · live demo data</p>
      <dl className="glass-bar mt-5 grid max-w-3xl grid-cols-2 gap-4 !rounded-[28px] p-5 sm:grid-cols-4">
        {[
          { l: "Members", v: s.profiles.length },
          { l: "Events", v: s.events.length },
          { l: "To mark attended", v: pendingRegs.length },
          { l: "Chapters to review", v: pendingChapters.length },
        ].map((x) => (
          <div key={x.l}><dd className="text-3xl font-extrabold"><CountUp to={x.v} /></dd><dt className="text-xs text-muted">{x.l}</dt></div>
        ))}
      </dl>
      <p role="status" aria-live="polite" className="mt-2 min-h-6 text-sm text-accent-2">{msg}</p>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card p-6" aria-labelledby="newev">
          <h2 id="newev" className="font-semibold">Create event</h2>
          <form onSubmit={createEvent} className="mt-4 grid gap-3" noValidate>
            <input className="input" aria-label="Title" placeholder="Title" value={ev.title} onChange={(e) => setEv({ ...ev, title: e.target.value })} />
            <textarea className="input" aria-label="Description" rows={2} placeholder="Description" value={ev.description} onChange={(e) => setEv({ ...ev, description: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <select className="input" aria-label="Type" value={ev.kind} onChange={(e) => setEv({ ...ev, kind: e.target.value as EventKind })}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select>
              <select className="input" aria-label="Mode" value={ev.mode} onChange={(e) => setEv({ ...ev, mode: e.target.value as EventMode })}>{MODES.map((m) => <option key={m}>{m}</option>)}</select>
              <input className="input" type="datetime-local" aria-label="Start" value={ev.date} onChange={(e) => setEv({ ...ev, date: e.target.value })} />
              <input className="input" aria-label="Venue" placeholder="Venue (optional)" value={ev.venue} onChange={(e) => setEv({ ...ev, venue: e.target.value })} />
              <input className="input" type="number" min={0} aria-label="Capacity" placeholder="Capacity" value={ev.capacity} onChange={(e) => setEv({ ...ev, capacity: e.target.value })} />
              <input className="input" type="number" min={0} aria-label="XP reward" placeholder="XP reward" value={ev.xp_reward} onChange={(e) => setEv({ ...ev, xp_reward: e.target.value })} />
            </div>
            <button className="btn btn-primary w-fit" type="submit">Publish event</button>
          </form>
        </section>

        <section className="card p-6" aria-labelledby="newann">
          <h2 id="newann" className="font-semibold">Post announcement</h2>
          <form onSubmit={post} className="mt-4 grid gap-3" noValidate>
            <input className="input" aria-label="Announcement title" placeholder="Title" value={ann.title} onChange={(e) => setAnn({ ...ann, title: e.target.value })} />
            <textarea className="input" aria-label="Announcement message" rows={3} placeholder="Message" value={ann.body} onChange={(e) => setAnn({ ...ann, body: e.target.value })} />
            <button className="btn btn-primary w-fit" type="submit">Post</button>
          </form>
        </section>

        <section className="card p-6" aria-labelledby="att">
          <h2 id="att" className="font-semibold">Mark attendance & issue certificates <span className="text-sm font-normal text-muted">({pendingRegs.length} pending)</span></h2>
          <ul className="mt-4 grid max-h-72 gap-2 overflow-auto">
            {pendingRegs.map((r) => (
              <li key={`${r.event_id}-${r.member_id}`} className="flex items-center justify-between gap-3 rounded-xl border border-line p-2.5 text-sm">
                <span><span className="font-medium">{memberName(r.member_id)}</span><span className="block text-xs text-muted">{evTitle(r.event_id)}</span></span>
                <button className="btn !py-1" onClick={() => { actions.markAttended(r.event_id, r.member_id); setMsg(`Certificate issued to ${memberName(r.member_id)}.`); }}><CheckCircle2 size={14} /> Attended</button>
              </li>
            ))}
            {pendingRegs.length === 0 && <li className="text-sm text-muted">Nothing waiting. Registrations appear here after members sign up for events.</li>}
          </ul>
        </section>

        <section className="card p-6" aria-labelledby="chap">
          <h2 id="chap" className="font-semibold">Chapter applications <span className="text-sm font-normal text-muted">({pendingChapters.length})</span></h2>
          <ul className="mt-4 grid gap-2">
            {pendingChapters.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-2.5 text-sm">
                <span><span className="font-medium">{c.name}</span><span className="block text-xs text-muted">{c.college} · {c.city}, {c.state}</span></span>
                <button className="btn !py-1" onClick={() => { actions.approveChapter(c.id); setMsg(`${c.name} approved.`); }}>Approve</button>
              </li>
            ))}
            {pendingChapters.length === 0 && <li className="text-sm text-muted">No applications waiting.</li>}
          </ul>
        </section>

        <section className="card p-6 md:col-span-2" aria-labelledby="apps">
          <h2 id="apps" className="font-semibold">Applications inbox <span className="text-sm font-normal text-muted">({s.applications.filter((a) => a.status === "new").length} new)</span></h2>
          <ul className="mt-4 grid gap-2 md:grid-cols-2">
            {s.applications.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 rounded-xl border border-line p-3 text-sm">
                <span><span className="font-medium">{a.name}</span> <span className="chip ml-1 capitalize">{a.kind}</span>
                  <span className="block text-xs text-muted">{a.email} · {a.city}</span><span className="mt-1 block">{a.message}</span></span>
                {a.status === "new" ? <button className="btn !py-1" onClick={() => actions.reviewApplication(a.id)}>Mark reviewed</button> : <span className="text-xs text-muted">Reviewed</span>}
              </li>
            ))}
            {s.applications.length === 0 && <li className="text-sm text-muted">No applications yet. Submit one from the Apply page.</li>}
          </ul>
        </section>

        <section className="card p-6 md:col-span-2" aria-labelledby="leads">
          <h2 id="leads" className="font-semibold">Partner enquiries <span className="text-sm font-normal text-muted">({leads.length})</span></h2>
          <ul className="mt-4 grid gap-2 md:grid-cols-2">
            {leads.map((p) => (
              <li key={p.id} className="rounded-xl border border-line p-3 text-sm">
                <p className="font-medium">{p.name} <span className="chip ml-1">{p.industry}</span></p>
                <p className="text-muted">{p.contact_name} · {p.contact_email}</p>
                {p.message && <p className="mt-1">{p.message}</p>}
              </li>
            ))}
            {leads.length === 0 && <li className="text-sm text-muted">No enquiries yet. Submit one from the Partners page to see it here.</li>}
          </ul>
        </section>
      </div>
      <TeamAdmin />
    </div>
  );
}
