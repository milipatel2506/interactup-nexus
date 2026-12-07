"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Award, ClipboardList, Lock, ScrollText, Star, Trophy, UserPlus } from "lucide-react";
import { actions, selectMe, useStore } from "@/lib/store";
import { MAX_ACTIVE_CLAIMS, POLICY, VAULT_KINDS, activeClaims, leaderboard, standing, vaultAccess } from "@/lib/team";
import { Hero3D } from "@/components/Hero3D";

const TABS = ["Leaderboard", "Tasks", "Peers", "Standing", "Vault"] as const;
type Tab = (typeof TABS)[number];

export default function TeamPage() {
  const s = useStore();
  const me = selectMe(s);
  const [tab, setTab] = useState<Tab>("Leaderboard");
  const [msg, setMsg] = useState("");

  const board = useMemo(
    () => leaderboard(s.team, { tasks: s.tasks, demerits: s.demerits, logs: s.logs, ratings: s.ratings }),
    [s.team, s.tasks, s.demerits, s.logs, s.ratings],
  );
  const nameOf = (id: string) => s.profiles.find((p) => p.id === id)?.full_name ?? "Member";
  const first = (id: string) => nameOf(id).split(" ")[0];

  if (!me) {
    return <Gate title="Team portal" body={<><Link href="/signin" className="text-accent-2 underline">Sign in</Link> with a team account to continue. The sign-in page has a demo team member.</>} />;
  }
  const entry = s.team.find((t) => t.member_id === me.id);
  if (!entry) return <Gate title="Team members only" body="Your account is not on the core team. Apply from the Apply page, or ask an admin to add you." />;

  const mine = board.find((b) => b.member_id === me.id)!;
  const st = standing(mine.demerits);
  const access = vaultAccess(mine, s.vaultMin);

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-12">
      <Hero3D variant="ring" tint="#6670ff" tint2="#9ec5ff" />
      <h1 className="text-3xl font-bold">Team portal</h1>
      <p className="mt-2 text-muted">{me.full_name} · {entry.title} · {entry.tenure}</p>
      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {([["Points", mine.points], ["Rank", `#${mine.rank} of ${board.length}`], ["Avg rating", mine.avgRating ?? "None yet"], ["Standing", st.label]] as const).map(([l, v]) => (
          <div key={l} className="card p-4"><dd className="text-2xl font-extrabold">{v}</dd><dt className="text-sm text-muted">{l}</dt></div>
        ))}
      </dl>

      <div role="tablist" aria-label="Team sections" className="mt-8 flex flex-wrap gap-2">
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`btn ${tab === t ? "btn-primary" : ""}`} onClick={() => { setTab(t); setMsg(""); }}>{t}</button>)}
      </div>
      <p role="status" aria-live="polite" className="mt-3 min-h-6 text-sm text-accent-2">{msg}</p>

      {tab === "Leaderboard" && (
        <Board
          board={board} me={me.id} first={first}
          titleOf={(id) => s.team.find((t) => t.member_id === id)?.title ?? ""}
          myLogs={s.logs.filter((l) => l.member_id === me.id)} recent={s.logs.slice(0, 5)}
          onLog={(t) => setMsg(actions.addLog(t) ? "Log added." : "Write at least 5 characters.")}
        />
      )}

      {tab === "Tasks" && (
        <section className="grid gap-4" aria-label="Tasks">
          {s.invites.filter((i) => i.to === me.id && i.status === "pending").map((i) => (
            <div key={i.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
              <span><UserPlus size={14} className="mr-1 inline" />{first(i.from)} invited you to “{s.tasks.find((t) => t.id === i.task_id)?.title}”</span>
              <span className="flex gap-2">
                <button className="btn btn-primary !py-1" onClick={() => { const r = actions.respondInvite(i.id, true); setMsg(r === "ok" ? "You joined the task." : r === "limit" ? `You already have ${MAX_ACTIVE_CLAIMS} active tasks.` : "That invite is no longer available."); }}>Accept</button>
                <button className="btn !py-1" onClick={() => { actions.respondInvite(i.id, false); setMsg("Invite declined."); }}>Decline</button>
              </span>
            </div>
          ))}
          <ul className="grid gap-3 md:grid-cols-2">
            {s.tasks.map((t) => {
              const own = t.claimed_by === me.id;
              return (
                <li key={t.id} className="card p-5">
                  <div className="flex items-start justify-between gap-2"><p className="font-semibold">{t.title}</p><span className="chip">{t.points} pts</span></div>
                  <p className="mt-1 text-sm text-muted">{t.detail}</p>
                  <p className="mt-2 text-xs capitalize text-muted">{t.status}{t.team_ids.length > 0 && ` · ${t.team_ids.map(first).join(", ")}`}</p>
                  {t.review && own && t.status === "claimed" && <p className="mt-2 text-xs text-warn">Feedback: {t.review}</p>}
                  {t.status === "open" && <button className="btn btn-primary mt-3" onClick={() => { const r = actions.claimTask(t.id); setMsg(r === "ok" ? "Task claimed." : r === "limit" ? `Limit: ${MAX_ACTIVE_CLAIMS} active tasks at a time.` : "Someone else claimed it."); }}>Claim task</button>}
                  {own && t.status === "claimed" && <SubmitBox onSubmit={(note) => setMsg(actions.submitTask(t.id, note) ? "Submitted for review." : "Add a short note (5+ characters).")} />}
                  {own && t.status === "claimed" && <InviteBox team={s.team} exclude={t.team_ids} first={first} onInvite={(id) => setMsg(actions.inviteTeammate(t.id, id) ? "Invite sent." : "Could not invite that person.")} />}
                  {!own && t.team_ids.includes(me.id) && t.status === "claimed" && <p className="mt-2 text-xs text-muted">You are on this task. {first(t.claimed_by ?? "")} submits it.</p>}
                  {t.status === "submitted" && <p className="mt-2 text-xs text-accent-2">Waiting for admin review.</p>}
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-muted">Points are shared in full by everyone on the task team when an admin approves it. You can hold {MAX_ACTIVE_CLAIMS} active tasks and hold {activeClaims(s.tasks, me.id)} now.</p>
        </section>
      )}

      {tab === "Peers" && (
        <Peers
          team={s.team} me={me.id} first={first} ratings={s.ratings}
          onRate={(i) => { const r = actions.rateMember(i); setMsg(r === "ok" ? "Rating saved." : r === "dup" ? "You already rated them for that project." : r === "self" ? "You cannot rate yourself." : "Check the person, stars and project name."); }}
        />
      )}

      {tab === "Standing" && (
        <section className="grid gap-4 md:grid-cols-2" aria-label="Standing">
          <div className="card p-5">
            <h2 className="font-semibold">Your record</h2>
            <p className="mt-1 text-sm">Current standing: <span className="font-semibold">{st.label}</span> ({mine.demerits} demerit point{mine.demerits === 1 ? "" : "s"})</p>
            <ul className="mt-3 grid gap-2 text-sm">
              {s.demerits.filter((d) => d.member_id === me.id).map((d) => <li key={d.id} className="rounded-xl border border-line p-3">−{d.points} · {d.reason}<span className="block text-xs text-muted">Issued by {first(d.issued_by)}</span></li>)}
              {mine.demerits === 0 && <li className="text-muted">Nothing on record.</li>}
            </ul>
          </div>
          <div className="card p-5">
            <h2 className="font-semibold">Accountability and proportionality policy</h2>
            <p className="mt-1 text-sm text-muted">Consequences scale with what is on record. Every demerit lists its reason and who issued it.</p>
            <ol className="mt-3 grid gap-2 text-sm">{POLICY.map((p) => <li key={p.label} className={`rounded-xl border p-3 ${p.label === st.label ? "border-accent" : "border-line"}`}><span className="font-medium">{p.label}</span> <span className="text-muted">({p.from}+ points)</span><span className="block text-muted">{p.rule}</span></li>)}</ol>
          </div>
        </section>
      )}

      {tab === "Vault" && (
        <section aria-label="Career Vault">
          <div className="card p-5">
            <p className="flex items-center gap-2 font-semibold">{access.open ? <Award size={16} className="text-good" /> : <Lock size={16} className="text-warn" />} Career Vault</p>
            <p className="mt-1 text-sm text-muted">{access.reason}</p>
            {!access.open && <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2" aria-hidden><div className="h-full bg-accent" style={{ width: `${Math.min(100, (mine.points / Math.max(1, s.vaultMin)) * 100)}%` }} /></div>}
          </div>
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {VAULT_KINDS.map((k) => {
              const doc = s.vault.find((v) => v.member_id === me.id && v.kind === k.id);
              return (
                <li key={k.id} className="card p-5">
                  <p className="font-semibold">{k.label}</p><p className="mt-1 text-sm text-muted">{k.blurb}</p>
                  {doc?.status === "issued" && doc.code ? <Link href={`/verify/${doc.code}`} className="btn mt-3">View · {doc.code}</Link>
                    : doc ? <p className="mt-3 text-sm text-accent-2">Requested. Waiting for an admin to issue it.</p>
                    : <button className="btn btn-primary mt-3" disabled={!access.open} onClick={() => { const r = actions.requestVault(k.id); setMsg(r === "ok" ? "Requested." : r === "locked" ? access.reason : "Already requested."); }}>Request</button>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function Gate({ title, body }: { title: string; body: React.ReactNode }) {
  return <div className="mx-auto max-w-xl px-4 py-20"><div className="card p-8 text-center"><Lock className="mx-auto text-muted" size={32} /><h1 className="mt-3 text-2xl font-bold">{title}</h1><p className="mt-2 text-muted">{body}</p></div></div>;
}

function Board({ board, me, first, titleOf, myLogs, recent, onLog }: {
  board: ReturnType<typeof leaderboard>; me: string; first: (id: string) => string; titleOf: (id: string) => string;
  myLogs: { id: string; text: string }[]; recent: { id: string; member_id: string; text: string }[]; onLog: (t: string) => void;
}) {
  const [q, setQ] = useState("");
  const [text, setText] = useState("");
  const rows = board.filter((b) => first(b.member_id).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="card p-5 lg:col-span-2" aria-label="Leaderboard">
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-semibold"><Trophy size={16} className="text-warn" /> Appreciation leaderboard</h2>
          <input className="input !w-40" placeholder="Search name" aria-label="Search leaderboard" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <ol className="mt-4 grid gap-2">
          {rows.map((b) => (
            <li key={b.member_id} className={`flex items-center justify-between rounded-xl border p-3 text-sm ${b.member_id === me ? "border-accent" : "border-line"}`}>
              <span><span className="mr-2 font-bold">#{b.rank}</span>{first(b.member_id)} {b.member_id === me && <span className="chip ml-1">You</span>}
                <span className="block text-xs text-muted">{titleOf(b.member_id)} · {b.tasks} task{b.tasks === 1 ? "" : "s"}{b.avgRating ? ` · ${b.avgRating} stars` : ""}</span></span>
              <span className="text-lg font-extrabold">{b.points}</span>
            </li>
          ))}
          {rows.length === 0 && <li className="text-sm text-muted">No one matches that name.</li>}
        </ol>
        <p className="mt-3 text-xs text-muted">Points = approved task points + 2 per log entry (up to 20) − demerits.</p>
      </section>
      <section className="card p-5" aria-label="Logs">
        <h2 className="flex items-center gap-2 font-semibold"><ScrollText size={16} /> Personal log</h2>
        <form className="mt-3 grid gap-2" onSubmit={(e) => { e.preventDefault(); onLog(text); setText(""); }}>
          <textarea className="input" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder="What did you do this week?" aria-label="Log entry" />
          <button className="btn btn-primary justify-self-start">Add log (+2 pts)</button>
        </form>
        <ul className="mt-3 grid gap-1 text-xs text-muted">{myLogs.slice(0, 3).map((l) => <li key={l.id}>• {l.text}</li>)}</ul>
        <h3 className="mt-4 text-sm font-medium">Recent team logs</h3>
        <ul className="mt-2 grid gap-1 text-xs text-muted">{recent.map((l) => <li key={l.id}><span className="text-fg">{first(l.member_id)}:</span> {l.text}</li>)}</ul>
      </section>
    </div>
  );
}

function SubmitBox({ onSubmit }: { onSubmit: (note: string) => void }) {
  const [note, setNote] = useState("");
  return (
    <form className="mt-3 grid gap-2" onSubmit={(e) => { e.preventDefault(); onSubmit(note); }}>
      <input className="input" aria-label="Submission note" placeholder="What did you deliver?" value={note} onChange={(e) => setNote(e.target.value)} />
      <button className="btn justify-self-start"><ClipboardList size={14} /> Submit for review</button>
    </form>
  );
}

function InviteBox({ team, exclude, first, onInvite }: { team: { member_id: string }[]; exclude: string[]; first: (id: string) => string; onInvite: (id: string) => void }) {
  const options = team.filter((t) => !exclude.includes(t.member_id));
  const [to, setTo] = useState("");
  if (options.length === 0) return null;
  return (
    <div className="mt-2 flex gap-2">
      <select className="input" aria-label="Invite teammate" value={to} onChange={(e) => setTo(e.target.value)}>
        <option value="">Invite a teammate…</option>
        {options.map((o) => <option key={o.member_id} value={o.member_id}>{first(o.member_id)}</option>)}
      </select>
      <button className="btn" disabled={!to} onClick={() => onInvite(to)}>Invite</button>
    </div>
  );
}

function Peers({ team, me, first, ratings, onRate }: {
  team: { member_id: string }[]; me: string; first: (id: string) => string;
  ratings: { id: string; from: string; to: string; stars: number; project: string; note: string }[];
  onRate: (i: { to: string; stars: number; project: string; note: string }) => void;
}) {
  const [to, setTo] = useState("");
  const [stars, setStars] = useState(5);
  const [project, setProject] = useState("");
  const [note, setNote] = useState("");
  const mine = ratings.filter((r) => r.from === me || r.to === me);
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <form className="card grid gap-3 p-5" aria-label="Rate a teammate" onSubmit={(e) => { e.preventDefault(); onRate({ to, stars, project, note }); }}>
        <h2 className="font-semibold">Rate a teammate</h2>
        <select className="input" aria-label="Teammate" value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">Choose a teammate…</option>
          {team.filter((t) => t.member_id !== me).map((t) => <option key={t.member_id} value={t.member_id}>{first(t.member_id)}</option>)}
        </select>
        <div role="radiogroup" aria-label="Stars" className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setStars(n)}><Star size={22} className={n <= stars ? "fill-warn text-warn" : "text-muted"} /></button>)}
        </div>
        <input className="input" placeholder="Project name" aria-label="Project name" value={project} onChange={(e) => setProject(e.target.value)} />
        <textarea className="input" rows={3} placeholder="What went well, and what could improve?" aria-label="Feedback" value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn btn-primary justify-self-start">Save rating</button>
      </form>
      <section className="card p-5" aria-label="Ratings">
        <h2 className="font-semibold">Ratings you gave and received</h2>
        <ul className="mt-3 grid gap-2 text-sm">
          {mine.map((r) => (
            <li key={r.id} className="rounded-xl border border-line p-3">
              <p>{r.from === me ? `You to ${first(r.to)}` : `${first(r.from)} to you`} · {r.stars} of 5<span className="text-muted"> · {r.project}</span></p>
              {r.note && <p className="mt-1 text-muted">{r.note}</p>}
            </li>
          ))}
          {mine.length === 0 && <li className="text-muted">No ratings yet.</li>}
        </ul>
      </section>
    </div>
  );
}
