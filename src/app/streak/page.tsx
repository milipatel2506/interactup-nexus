"use client";
import { useState } from "react";
import { Copy, Flame, FastForward, SkipForward } from "lucide-react";
import { applyCheckin, liveStreak, toDay } from "@/lib/engine";
import { selectMe, useNow, useStore } from "@/lib/store";
import type { Profile } from "@/lib/types";
import { Hero3D } from "@/components/Hero3D";

const LADDER = [
  { days: 1, name: "First flame" },
  { days: 3, name: "Spark" },
  { days: 7, name: "Momentum" },
  { days: 14, name: "Blaze" },
  { days: 30, name: "Inferno" },
  { days: 60, name: "Legend" },
];

const BASE_DAY = "2026-01-01";
const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

const blank: Profile = { id: "sim", full_name: "You", handle: "sim", role: "member", chapter_id: null, headline: "", city: "", interests: [], goals: [], xp: 0, streak: 0, best_streak: 0, last_checkin: null };

export default function StreakArena() {
  const s = useStore();
  const me = selectMe(s);
  const [sim, setSim] = useState<Profile>(blank);
  const [day, setDay] = useState(BASE_DAY);
  const [log, setLog] = useState<string[]>(["Simulator ready. This never changes your real streak."]);
  const [milestone, setMilestone] = useState("");
  const [win, setWin] = useState("");
  const [copied, setCopied] = useState(false);

  const live = liveStreak(sim, day);
  const rung = LADDER.filter((l) => live >= l.days).length;
  const push = (t: string) => setLog((l) => [t, ...l].slice(0, 12));

  const checkIn = () => {
    const r = applyCheckin(sim, day);
    if (r.alreadyDone) return push(`${day}: already checked in.`);
    setSim(r.profile);
    push(`${day}: checked in. Streak ${r.profile.streak}, +${r.gained} XP.`);
  };
  const skip = (n: number, checkEach: boolean) => {
    let p = sim; let d = day;
    for (let i = 0; i < n; i++) {
      d = addDays(d, 1);
      if (checkEach) p = applyCheckin(p, d).profile;
    }
    setDay(d); setSim(p);
    push(checkEach ? `Fast forwarded ${n} days with a check in each day. Streak ${p.streak}.` : `Skipped ${n} day${n > 1 ? "s" : ""}. ${liveStreak(p, d) === 0 ? "Streak lapsed to 0." : "Streak still alive."}`);
  };

  const post = milestone.trim() && win.trim()
    ? `${milestone.trim()}\n\nHere is what I did: ${win.trim()}\n\nI learned it through InteractUp, a free youth community for speaking, leadership and building. If you want to start small, join us at interactup.in.\n\n#PublicSpeaking #Leadership #Students`
    : "";
  const copy = async () => {
    try { await navigator.clipboard.writeText(post); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { setCopied(false); }
  };

  const today = toDay(new Date(useNow()));
  const board = [...s.profiles].sort((a, b) => liveStreak(b, today) - liveStreak(a, today) || b.xp - a.xp).slice(0, 8);

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-12">
      <Hero3D variant="knot" tint="#ffb020" tint2="#ffd27a" />
      <h1 className="text-3xl font-bold">Streak Arena</h1>
      <p className="mt-2 max-w-2xl text-muted">Show up daily, climb the ladder, and turn your wins into posts people remember.</p>

      <section className="card mt-8 p-6" aria-labelledby="ladder">
        <h2 id="ladder" className="font-semibold">Streak ladder</h2>
        <ol className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-6">
          {LADDER.map((l, i) => {
            const on = i < rung;
            return (
              <li key={l.name} aria-current={i === rung - 1 ? "step" : undefined} className={`rounded-xl border p-3 text-center ${on ? "border-accent bg-surface-2" : "border-line opacity-60"}`}>
                <Flame className={`mx-auto ${on ? "text-warn" : "text-muted"}`} size={20} />
                <p className="mt-1 text-sm font-semibold">{l.name}</p>
                <p className="text-xs text-muted">{l.days} day{l.days > 1 ? "s" : ""}</p>
              </li>
            );
          })}
        </ol>
        {me && <p className="mt-3 text-sm text-muted">Your real streak: <span className="font-semibold text-fg">{liveStreak(me, today)} days</span></p>}
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="card p-6" aria-labelledby="sim">
          <h2 id="sim" className="font-semibold">Streak simulator</h2>
          <p className="mt-1 text-sm text-muted">Try the rules safely: miss a day and the streak resets, hit day 7 for a bonus.</p>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-line p-3"><dd className="text-2xl font-extrabold">{live}</dd><dt className="text-xs text-muted">Streak</dt></div>
            <div className="rounded-xl border border-line p-3"><dd className="text-2xl font-extrabold">{sim.xp}</dd><dt className="text-xs text-muted">XP</dt></div>
            <div className="rounded-xl border border-line p-3"><dd className="text-sm font-bold">{day}</dd><dt className="text-xs text-muted">Sim date</dt></div>
          </dl>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={checkIn}><Flame size={14} /> Check in</button>
            <button className="btn" onClick={() => skip(1, false)}><SkipForward size={14} /> Skip a day</button>
            <button className="btn" onClick={() => skip(7, true)}><FastForward size={14} /> 7 days, all in</button>
            <button className="btn" onClick={() => { setSim(blank); setDay(BASE_DAY); setLog(["Reset."]); }}>Reset</button>
          </div>
          <ul className="mt-4 grid max-h-48 gap-1 overflow-auto text-xs text-muted" aria-live="polite">{log.map((l, i) => <li key={`${i}-${l}`}>{l}</li>)}</ul>
        </section>

        <section id="linkedin" className="card p-6" aria-labelledby="li">
          <h2 id="li" className="font-semibold">LinkedIn post builder</h2>
          <p className="mt-1 text-sm text-muted">Turn a milestone into a post in your own words.</p>
          <label className="mt-4 grid gap-1 text-sm">Milestone
            <input className="input" placeholder="I spoke on stage for the first time" value={milestone} onChange={(e) => setMilestone(e.target.value)} />
          </label>
          <label className="mt-3 grid gap-1 text-sm">What you did or won
            <textarea className="input" rows={3} placeholder="Gave a two minute talk, got feedback, and finished a 14 day streak." value={win} onChange={(e) => setWin(e.target.value)} />
          </label>
          <div className="mt-4 rounded-xl border border-line bg-surface-2 p-3 text-sm whitespace-pre-wrap" aria-live="polite">{post || "Your post preview appears here."}</div>
          <button className="btn mt-3" disabled={!post} onClick={copy}><Copy size={14} /> {copied ? "Copied" : "Copy post"}</button>
        </section>
      </div>

      <section className="card mt-6 p-6" aria-labelledby="top">
        <h2 id="top" className="font-semibold">Longest live streaks (demo members)</h2>
        <ol className="mt-3 grid gap-2 text-sm md:grid-cols-2">
          {board.map((p, i) => <li key={p.id} className="flex justify-between rounded-xl border border-line p-2.5"><span>{i + 1}. {p.full_name.split(" ")[0]} · {p.city}</span><span className="text-muted">{liveStreak(p, today)} days · {p.xp} XP</span></li>)}
        </ol>
      </section>
    </div>
  );
}
