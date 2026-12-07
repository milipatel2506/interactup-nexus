"use client";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Award, CalendarCheck, Flame, Lock, Zap } from "lucide-react";
import { actions, selectMe, useStore } from "@/lib/store";
import { badgesFor, levelFor, liveStreak, toDay } from "@/lib/engine";
import { BADGES } from "@/lib/seed";
import { PassportCard } from "@/components/PassportCard";
import { GlassSwitch } from "@/components/glass";
import { setSoundEnabled, soundEnabled, subscribeSound } from "@/lib/sound";

export default function PassportPage() {
  const s = useStore();
  const me = selectMe(s);
  const [msg, setMsg] = useState("");
  const sfx = useSyncExternalStore(subscribeSound, soundEnabled, () => true);

  if (!me) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="text-3xl font-bold">Your passport is waiting</h1>
        <p className="mt-2 text-muted">Sign in to check in daily, earn XP and collect certificates.</p>
        <Link href="/signin" className="btn btn-primary mt-6">Join / Sign in</Link>
      </div>
    );
  }

  const lv = levelFor(me.xp);
  const streak = liveStreak(me);
  const doneToday = me.last_checkin === toDay();
  const myRegs = s.registrations.filter((r) => r.member_id === me.id && r.status !== "cancelled");
  const attended = myRegs.filter((r) => r.status === "attended");
  const myCircles = s.circles.filter((c) => c.member_ids.includes(me.id));
  const earned = new Set(badgesFor(me, { attended: attended.length, inCircle: myCircles.length > 0 }));
  const chapter = s.chapters.find((c) => c.id === me.chapter_id);
  const rank = [...s.profiles].sort((a, b) => b.xp - a.xp).findIndex((p) => p.id === me.id) + 1;
  const evTitle = (id: string) => s.events.find((e) => e.id === id)?.title ?? "Event";
  const stamps = attended.map((r) => {
    const ev = s.events.find((e) => e.id === r.event_id);
    return { id: r.event_id, title: ev?.title ?? "Event", date: ev ? new Date(ev.starts_at).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }) : "" };
  });
  const mySpeaks = s.speaks.filter((c) => c.member_id === me.id);
  const verifyCode = mySpeaks.at(-1)?.code ?? [...attended].reverse().find((r) => r.certificate_code)?.certificate_code ?? null;

  const onCheckIn = () => {
    const r = actions.checkIn();
    setMsg(r.alreadyDone ? "Already checked in today. Come back tomorrow." : `Checked in. +${r.gained} XP`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="mb-8">
        <PassportCard name={me.full_name} handle={me.handle} city={me.city} chapter={chapter ? chapter.name : "No chapter yet"} level={lv.level} xp={me.xp} rank={rank} total={s.profiles.length} stamps={stamps} verifyCode={verifyCode} />
      </div>
      <header className="card flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="chip">{chapter ? chapter.name : "No chapter yet"}</p>
          <h1 className="mt-2 text-3xl font-bold">{me.full_name}</h1>
          <p className="text-muted">@{me.handle} · {me.city} · rank #{rank} of {s.profiles.length}</p>
        </div>
        <div className="w-full md:w-80">
          <div className="flex items-end justify-between"><span className="text-sm text-muted">Level</span><span className="text-3xl font-extrabold">{lv.level}</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={lv.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progress to next level">
            <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${lv.pct}%` }} />
          </div>
          <p className="mt-1 text-xs text-muted">{me.xp} XP · {lv.span - lv.into} XP to level {lv.level + 1}</p>
          <div className="mt-4 flex items-center justify-between gap-3 text-sm"><span className="text-muted">Interface sounds</span><GlassSwitch checked={sfx} onChange={setSoundEnabled} label="Interface sounds" /></div>
        </div>
      </header>

      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <section className="card p-6" aria-labelledby="streak">
          <h2 id="streak" className="flex items-center gap-2 font-semibold"><Flame className="text-warn" size={18} /> Daily streak</h2>
          <p className="mt-3 text-5xl font-extrabold">{streak}<span className="ml-1 text-base font-medium text-muted">days</span></p>
          <p className="text-sm text-muted">Best: {me.best_streak} days · bonus +50 XP every 7th day</p>
          <button className="btn btn-primary mt-5 w-full justify-center" onClick={onCheckIn} disabled={doneToday}>
            <CalendarCheck size={16} /> {doneToday ? "Checked in today" : "Check in (+10 XP)"}
          </button>
          <p role="status" aria-live="polite" className="mt-2 min-h-5 text-sm text-accent-2">{msg}</p>
        </section>

        <section className="card p-6 md:col-span-2" aria-labelledby="badges">
          <h2 id="badges" className="flex items-center gap-2 font-semibold"><Award size={18} className="text-accent-2" /> Badges <span className="text-sm font-normal text-muted">{earned.size}/{BADGES.length}</span></h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {BADGES.map((b) => {
              const has = earned.has(b.id);
              return (
                <li key={b.id} className={`flex items-center gap-3 rounded-xl border border-line p-3 ${has ? "bg-surface-2" : "opacity-60"}`}>
                  <span className={`grid size-10 place-items-center rounded-full ${has ? "bg-accent text-accent-fg" : "bg-surface-2 text-muted"}`}>{has ? <Zap size={18} /> : <Lock size={16} />}</span>
                  <span><span className="block text-sm font-medium">{b.name}</span><span className="block text-xs text-muted">{b.description}</span></span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="card p-6" aria-labelledby="regs">
          <h2 id="regs" className="font-semibold">My events & certificates</h2>
          {myRegs.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Nothing yet. <Link href="/events" className="text-accent-2 underline">Find an event</Link> and register in one tap.</p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {myRegs.map((r) => (
                <li key={r.event_id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-3 text-sm">
                  <span>{evTitle(r.event_id)}</span>
                  {r.certificate_code ? <Link href={`/verify/${r.certificate_code}`} className="chip !text-good">Certificate {r.certificate_code}</Link> : <span className="chip">Registered</span>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-6" aria-labelledby="circles">
          <h2 id="circles" className="font-semibold">My circles</h2>
          {myCircles.length === 0 ? (
            <p className="mt-3 text-sm text-muted">You haven&apos;t joined a circle. <Link href="/circles" className="text-accent-2 underline">Get matched</Link> with peers who share your goals.</p>
          ) : (
            <ul className="mt-3 grid gap-2">
              {myCircles.map((c) => (
                <li key={c.id} className="rounded-xl border border-line p-3 text-sm">
                  <p className="font-medium">{c.name}</p><p className="text-muted">{c.member_ids.length} members · {c.theme}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
