"use client";
import { useState } from "react";
import { actions, useStore } from "@/lib/store";
import { VAULT_KINDS, leaderboard } from "@/lib/team";

// Admin master console for the team portal. Every action re-checks the admin role inside the store.
export function TeamAdmin() {
  const s = useStore();
  const [msg, setMsg] = useState("");
  const [fb, setFb] = useState<Record<string, string>>({});
  const nameOf = (id: string) => s.profiles.find((p) => p.id === id)?.full_name ?? "Member";
  const board = leaderboard(s.team, { tasks: s.tasks, demerits: s.demerits, logs: s.logs, ratings: s.ratings });
  const submitted = s.tasks.filter((t) => t.status === "submitted");
  const requests = s.vault.filter((v) => v.status === "requested");
  const candidates = s.profiles.filter((p) => !s.team.some((t) => t.member_id === p.id)).slice(0, 30);

  const form = (e: React.FormEvent<HTMLFormElement>, run: (f: FormData) => boolean, ok: string, bad: string) => {
    e.preventDefault();
    const el = e.currentTarget;
    setMsg(run(new FormData(el)) ? ok : bad);
    el.reset();
  };

  return (
    <section className="mt-10" aria-labelledby="team-ops">
      <h2 id="team-ops" className="text-2xl font-bold">Team operations</h2>
      <p role="status" aria-live="polite" className="mt-2 min-h-6 text-sm text-accent-2">{msg}</p>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="card p-6">
          <h3 className="font-semibold">Task reviews <span className="text-sm font-normal text-muted">({submitted.length})</span></h3>
          <ul className="mt-3 grid gap-3">
            {submitted.map((t) => (
              <li key={t.id} className="rounded-xl border border-line p-3 text-sm">
                <p className="font-medium">{t.title} <span className="chip ml-1">{t.points} pts</span></p>
                <p className="text-xs text-muted">{t.team_ids.map((i) => nameOf(i).split(" ")[0]).join(", ")}: {t.note}</p>
                <input className="input mt-2" aria-label={`Feedback for ${t.title}`} placeholder="Feedback if sending back" value={fb[t.id] ?? ""} onChange={(e) => setFb({ ...fb, [t.id]: e.target.value })} />
                <div className="mt-2 flex gap-2">
                  <button className="btn btn-primary !py-1" onClick={() => setMsg(actions.reviewTask(t.id, true) ? "Approved. Points awarded to the whole task team." : "Could not approve.")}>Approve</button>
                  <button className="btn !py-1" onClick={() => setMsg(actions.reviewTask(t.id, false, fb[t.id] ?? "") ? "Sent back with feedback." : "Could not send back.")}>Send back</button>
                </div>
              </li>
            ))}
            {submitted.length === 0 && <li className="text-sm text-muted">No submissions waiting.</li>}
          </ul>
        </div>

        <form className="card grid gap-3 p-6" aria-label="Create task" onSubmit={(e) => form(e, (f) => actions.createTask({ title: String(f.get("title") ?? "").trim(), detail: String(f.get("detail") ?? "").trim(), points: Number(f.get("points")) }), "Task created.", "Check the title and points (1 to 100).")}>
          <h3 className="font-semibold">Create a task</h3>
          <input name="title" className="input" placeholder="Title" aria-label="Task title" required minLength={4} />
          <textarea name="detail" className="input" rows={2} placeholder="What does done look like?" aria-label="Task detail" />
          <input name="points" type="number" min={1} max={100} defaultValue={20} className="input" aria-label="Points" />
          <button className="btn btn-primary justify-self-start">Create</button>
        </form>

        <form className="card grid gap-3 p-6" aria-label="Issue demerit" onSubmit={(e) => form(e, (f) => actions.issueDemerit({ member_id: String(f.get("member")), points: Number(f.get("points")), reason: String(f.get("reason") ?? "") }), "Demerit recorded with your name as issuer.", "Check the person, points (1 to 5) and give a reason.")}>
          <h3 className="font-semibold">Issue a demerit</h3>
          <select name="member" className="input" aria-label="Team member" required>{s.team.map((t) => <option key={t.member_id} value={t.member_id}>{nameOf(t.member_id)}</option>)}</select>
          <input name="points" type="number" min={1} max={5} defaultValue={1} className="input" aria-label="Demerit points" />
          <input name="reason" className="input" placeholder="Reason (shown to the member)" aria-label="Reason" required minLength={5} />
          <button className="btn justify-self-start">Record demerit</button>
        </form>

        <div className="card p-6">
          <h3 className="font-semibold">Career Vault <span className="text-sm font-normal text-muted">({requests.length} requests)</span></h3>
          <ul className="mt-3 grid gap-2">
            {requests.map((v) => (
              <li key={v.id} className="flex items-center justify-between gap-3 rounded-xl border border-line p-2.5 text-sm">
                <span>{nameOf(v.member_id)}<span className="block text-xs text-muted">{VAULT_KINDS.find((k) => k.id === v.kind)?.label}</span></span>
                <button className="btn !py-1" onClick={() => setMsg(actions.issueVault(v.id) ? "Issued with a verifiable code." : "Could not issue.")}>Issue</button>
              </li>
            ))}
            {requests.length === 0 && <li className="text-sm text-muted">No requests waiting.</li>}
          </ul>
          <form className="mt-4 flex items-center gap-2 text-sm" aria-label="Vault minimum points" onSubmit={(e) => form(e, (f) => actions.setVaultMin(Number(f.get("min"))), "Minimum updated.", "Enter 0 to 1000.")}>
            <label htmlFor="vmin">Unlock at</label>
            <input id="vmin" name="min" type="number" min={0} max={1000} defaultValue={s.vaultMin} key={s.vaultMin} className="input !w-24" />
            <span className="text-muted">points</span><button className="btn !py-1">Save</button>
          </form>
        </div>

        <div className="card p-6 md:col-span-2">
          <h3 className="font-semibold">Roster <span className="text-sm font-normal text-muted">({s.team.length})</span></h3>
          <ul className="mt-3 grid gap-2 md:grid-cols-3">
            {board.map((b) => {
              const e = s.team.find((t) => t.member_id === b.member_id);
              return <li key={b.member_id} className="rounded-xl border border-line p-2.5 text-sm"><span className="font-medium">{nameOf(b.member_id)}</span><span className="block text-xs text-muted">{e?.title} · {e?.tenure} · {b.points} pts · {b.demerits} demerit{b.demerits === 1 ? "" : "s"}</span></li>;
            })}
          </ul>
          <form className="mt-4 flex flex-wrap items-center gap-2" aria-label="Add to team" onSubmit={(e) => form(e, (f) => actions.addToTeam(String(f.get("member")), String(f.get("title") ?? "").trim() || "Associate"), "Added to the team.", "Could not add that person.")}>
            <select name="member" className="input !w-52" aria-label="Member to add">{candidates.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select>
            <input name="title" className="input !w-48" placeholder="Title (e.g. Associate)" aria-label="Title" />
            <button className="btn">Add to team</button>
          </form>
          <button className="btn mt-4" onClick={() => { void navigator.clipboard?.writeText(JSON.stringify({ team: s.team, tasks: s.tasks, ratings: s.ratings, demerits: s.demerits, logs: s.logs, vault: s.vault }, null, 2)); setMsg("Team data copied as JSON."); }}>Export team data (copy JSON)</button>
        </div>
      </div>
    </section>
  );
}
