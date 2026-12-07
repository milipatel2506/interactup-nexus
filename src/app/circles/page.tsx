"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Sparkles, Users } from "lucide-react";
import { actions, selectMe, useStore } from "@/lib/store";
import { levelFor, matchCircles } from "@/lib/engine";
import { MatchQuiz } from "@/components/MatchQuiz";
import { Hero3D } from "@/components/Hero3D";

const AVATAR_BG = ["linear-gradient(135deg,#7a8bff,#b79bff)", "linear-gradient(135deg,#3ec9a7,#7fe3ff)", "linear-gradient(135deg,#ff9a6b,#ffc46b)", "linear-gradient(135deg,#ff7fb0,#c58bff)"];

export default function CirclesPage() {
  const s = useStore();
  const me = selectMe(s);
  const [msg, setMsg] = useState("");

  const matches = useMemo(() => (me ? matchCircles(me, s.circles) : null), [me, s.circles]);
  const list = matches ?? s.circles.map((circle) => ({ circle, score: 0, reasons: [] as string[] }));
  const peers = useMemo(() => {
    if (!me) return [];
    return s.profiles
      .filter((p) => p.id !== me.id && p.role === "member")
      .map((p) => ({ p, shared: p.interests.filter((i) => me.interests.includes(i)) }))
      .sort((a, b) => b.shared.length - a.shared.length || b.p.xp - a.p.xp)
      .slice(0, 6);
  }, [me, s.profiles]);
  const nameOf = (id: string) => s.profiles.find((p) => p.id === id)?.full_name.split(" ")[0] ?? "Member";

  const join = (id: string) => {
    const r = actions.joinCircle(id);
    setMsg(r === "ok" ? "Welcome to the circle." : r === "full" ? "That circle is full. Try another match." : "Please sign in first.");
  };

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-12">
      <div className="drift" aria-hidden>
        <span className="drift-blob b1" /><span className="drift-blob b2" /><span className="drift-blob b3" /><span className="drift-blob b4" />
        <span className="drift-orb" style={{ width: 120, height: 120, left: "6%", top: "58%" }} />
        <span className="drift-orb" style={{ width: 70, height: 70, left: "44%", top: "14%", animationDelay: "-4s" }} />
        <span className="drift-orb" style={{ width: 160, height: 160, right: "5%", top: "46%", animationDelay: "-7s" }} />
      </div>
      <Hero3D variant="cluster" tint="#3ec9a7" tint2="#bff5e3" />
      <h1 className="text-3xl font-bold">Find your circle</h1>
      <p className="mt-2 max-w-2xl text-muted">Small, supportive groups of 10 to 12 peers. We rank circles against your interests and goals and tell you exactly why.</p>
      {!me && (
        <p className="card mt-5 p-4 text-sm">
          <Link href="/signin" className="text-accent-2 underline">Sign in</Link> to see matches ranked for you.
        </p>
      )}
      <p role="status" aria-live="polite" className="mt-4 min-h-6 text-sm text-accent-2">{msg}</p>

      <div className="mt-2 grid gap-5 md:grid-cols-2">
        {list.map(({ circle, score, reasons }, i) => {
          const joined = !!me && circle.member_ids.includes(me.id);
          const full = circle.member_ids.length >= circle.max_size;
          return (
            <article key={circle.id} className="card glass-nest p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="chip capitalize">{circle.theme}</span>
                  <h2 className="mt-2 text-lg font-semibold">{circle.name}</h2>
                </div>
                {me && (
                  <div className="text-right" aria-label={`Match score ${score} percent`}>
                    <p className="flex items-center justify-end gap-1 text-2xl font-extrabold">{i === 0 && score > 0 && <Sparkles size={16} className="text-warn" />}{score}%</p>
                    <p className="text-xs text-muted">match</p>
                  </div>
                )}
              </div>
              <p className="mt-2 text-sm text-muted">{circle.description}</p>
              {me && reasons.length > 0 && (
                <ul className="mt-3 grid gap-1 text-xs text-muted">{reasons.map((r) => <li key={r}>• {r}</li>)}</ul>
              )}
              <div className="mt-4 flex items-center justify-between">
                <div className="flex items-center gap-3 text-sm text-muted">
                  {circle.member_ids.length > 0 && (
                    <span className="avatar-stack" aria-hidden>
                      {circle.member_ids.slice(0, 4).map((id, k) => (
                        <span key={id} style={{ background: AVATAR_BG[k % AVATAR_BG.length] }}>{nameOf(id).charAt(0)}</span>
                      ))}
                    </span>
                  )}
                  <span className="flex items-center gap-1"><Users size={14} />{circle.member_ids.length}/{circle.max_size}</span>
                  {circle.member_ids.length > 0 && <span className="hidden sm:inline">· {circle.member_ids.slice(0, 3).map(nameOf).join(", ")}</span>}</div>
                {joined ? (
                  <button className="btn" onClick={() => { actions.leaveCircle(circle.id); setMsg("You left the circle."); }}>Joined · Leave</button>
                ) : me ? (
                  <button className="btn btn-primary" disabled={full} onClick={() => join(circle.id)}>{full ? "Full" : "Join circle"}</button>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-2">
        <MatchQuiz />
        <section className="card p-6" aria-labelledby="peers">
          <h2 id="peers" className="text-xl font-semibold">Peers like you</h2>
          {me ? (
            <ul className="mt-4 grid gap-3">
              {peers.map(({ p, shared }) => (
                <li key={p.id} className="rounded-xl border border-line p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{p.full_name.split(" ")[0]} <span className="text-sm text-muted">· {p.city}</span></p>
                    <span className="chip">Lv {levelFor(p.xp).level}</span>
                  </div>
                  <p className="mt-1 text-sm text-muted">{p.headline}</p>
                  {shared.length > 0 && <p className="mt-1 text-xs text-accent-2">Shared: {shared.join(", ")}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-muted"><Link href="/signin" className="text-accent-2 underline">Sign in</Link> to see members who share your interests.</p>
          )}
        </section>
      </div>
    </div>
  );
}
