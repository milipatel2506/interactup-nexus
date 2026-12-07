"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarDays, MapPin, Users, Zap, Award } from "lucide-react";
import { actions, selectMe, useNow, useStore } from "@/lib/store";
import type { EventKind } from "@/lib/types";
import { Hero3D } from "@/components/Hero3D";
import { GlassTabs } from "@/components/glass";

const KINDS: ("all" | EventKind)[] = ["all", "debate", "workshop", "challenge", "circle", "webinar", "summit"];
const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function EventsPage() {
  const s = useStore();
  const me = selectMe(s);
  const [kind, setKind] = useState<"all" | EventKind>("all");
  const [msg, setMsg] = useState("");
  const now = useNow();

  const { upcoming, past } = useMemo(() => {
    const list = s.events.filter((e) => kind === "all" || e.kind === kind).sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    return { upcoming: list.filter((e) => Date.parse(e.starts_at) >= now), past: list.filter((e) => Date.parse(e.starts_at) < now).reverse() };
  }, [s.events, kind, now]);

  const count = (id: string) => s.registrations.filter((r) => r.event_id === id && r.status !== "cancelled").length;
  const mine = (id: string) => s.registrations.find((r) => r.event_id === id && r.member_id === me?.id && r.status !== "cancelled");

  const onRegister = (id: string) => {
    const r = actions.register(id);
    setMsg(r === "ok" ? "You're in! See you there." : r === "full" ? "Sorry, this event is full." : r === "dup" ? "You're already registered." : "Please sign in to register.");
  };

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-12">
      <Hero3D variant="ring" tint="#8f9bff" tint2="#ffd0b0" />
      <h1 className="text-3xl font-bold">Events & competitions</h1>
      <p className="mt-2 max-w-2xl text-muted">Register in one tap. No forms, no WhatsApp hunting. Attend to earn XP and a verifiable certificate.</p>

      <div className="mt-6"><GlassTabs options={KINDS} value={kind} onChange={setKind} label="Filter by type" /></div>
      <p role="status" aria-live="polite" className="mt-4 min-h-6 text-sm text-accent-2">{msg}</p>

      <div className="mt-2 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {upcoming.map((e) => {
          const taken = count(e.id);
          const reg = mine(e.id);
          const full = e.capacity !== null && taken >= e.capacity;
          return (
            <article key={e.id} className="card flex flex-col p-5">
              <div className="flex items-center justify-between"><span className="chip capitalize">{e.kind}</span><span className="chip"><Zap size={11} className="mr-1" />+{e.xp_reward} XP</span></div>
              <h2 className="mt-3 text-lg font-semibold">{e.title}</h2>
              <p className="mt-1 flex-1 text-sm text-muted">{e.description}</p>
              <ul className="mt-4 grid gap-1 text-sm text-muted">
                <li className="flex items-center gap-2"><CalendarDays size={14} />{fmt(e.starts_at)}</li>
                <li className="flex items-center gap-2"><MapPin size={14} />{e.venue ?? "Online"} · <span className="capitalize">{e.mode.replace("_", " ")}</span></li>
                <li className="flex items-center gap-2"><Users size={14} />{taken}{e.capacity ? ` / ${e.capacity}` : ""} registered</li>
              </ul>
              <div className="mt-4">
                {reg ? (
                  <button className="btn w-full justify-center" onClick={() => { actions.cancelRegistration(e.id); setMsg("Registration cancelled."); }}>Registered · Cancel</button>
                ) : me ? (
                  <button className="btn btn-primary w-full justify-center" disabled={full} onClick={() => onRegister(e.id)}>{full ? "Full" : "Register free"}</button>
                ) : (
                  <Link href="/signin" className="btn btn-primary w-full justify-center">Sign in to register</Link>
                )}
              </div>
            </article>
          );
        })}
        {upcoming.length === 0 && <p className="text-muted">No upcoming events of this type yet.</p>}
      </div>

      {past.length > 0 && (
        <section className="mt-14" aria-labelledby="past">
          <h2 id="past" className="text-xl font-semibold">Past events</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {past.map((e) => (
              <div key={e.id} className="card flex items-center justify-between p-4 text-sm">
                <div><p className="font-medium">{e.title}</p><p className="text-muted">{fmt(e.starts_at)}</p></div>
                <span className="chip"><Award size={11} className="mr-1" />Certificates issued</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
