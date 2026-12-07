"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Shield, User, Building2 } from "lucide-react";
import { actions, useStore, useSyncStatus } from "@/lib/store";
import { PassportCard } from "@/components/PassportCard";
import { LiquidLogo } from "@/components/LiquidLogo";

const INTERESTS = ["public speaking", "debate", "wellness", "startups", "design", "finance", "writing", "tech", "theatre", "leadership"];
const GOALS = ["conquer stage fear", "build a network", "launch a startup", "find mentors", "make friends", "get internships"];

function toggle(list: string[], v: string) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

export default function SignInPage() {
  const router = useRouter();
  const s = useStore();
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [chapter, setChapter] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [goals, setGoals] = useState<string[]>([]);
  const [err, setErr] = useState("");
  const sync = useSyncStatus();
  const live = sync === "live"; // real accounts on the shared database
  const [mode, setMode] = useState<"join" | "login">("join");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const login = live && mode === "login";

  const demo = (id: string, to: string) => { actions.signIn(id); router.push(to); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr("");
    if (live) {
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErr("Enter a valid email address.");
      if (password.length < 6) return setErr("Use a password with at least 6 characters.");
    }
    if (login) {
      setBusy(true);
      const r = await actions.signInRemote(email.trim(), password);
      setBusy(false);
      if (!r.ok) return setErr(r.message ?? "Could not sign in.");
      return router.push("/passport");
    }
    if (name.trim().length < 2) return setErr("Please enter your name.");
    if (interests.length === 0) return setErr("Pick at least one interest so we can match you.");
    const profile = { full_name: name.trim(), city: city.trim() || "India", interests, goals, chapter_id: chapter || null };
    if (live) {
      setBusy(true);
      const r = await actions.signUpRemote({ email: email.trim(), password, ...profile });
      setBusy(false);
      if (!r.ok) return setErr(r.message ?? "Could not create the account.");
    } else {
      actions.signUp(profile);
    }
    router.push("/passport");
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-14 md:grid-cols-2">
      <section aria-labelledby="join" className="card p-6">
        <h1 id="join" className="text-2xl font-bold">{login ? "Welcome back" : "Join InteractUp"}</h1>
        <p className="mt-1 text-sm text-muted">{login ? "Sign in to your passport." : "Free forever. Create your passport and start your streak."}</p>
        <form onSubmit={submit} className="mt-5 grid gap-4" noValidate>
          {!login && (<>
          <label className="grid gap-1 text-sm">Full name
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </label>
          <label className="grid gap-1 text-sm">City
            <input className="input" value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" />
          </label>
          <label className="grid gap-1 text-sm">Your chapter (optional)
            <select className="input" value={chapter} onChange={(e) => setChapter(e.target.value)}>
              <option value="">No chapter yet</option>
              {s.chapters.filter((c) => c.status === "active").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          </>)}
          {live && (<>
          <label className="grid gap-1 text-sm">Email
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>
          <label className="grid gap-1 text-sm">Password
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={login ? "current-password" : "new-password"} />
          </label>
          </>)}
          {!login && (<>
          <fieldset>
            <legend className="text-sm">Interests</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {INTERESTS.map((i) => (
                <button type="button" key={i} aria-pressed={interests.includes(i)} onClick={() => setInterests(toggle(interests, i))}
                  className={`chip cursor-pointer ${interests.includes(i) ? "!border-accent !text-fg" : ""}`}>{i}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="text-sm">What do you want from InteractUp?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {GOALS.map((g) => (
                <button type="button" key={g} aria-pressed={goals.includes(g)} onClick={() => setGoals(toggle(goals, g))}
                  className={`chip cursor-pointer ${goals.includes(g) ? "!border-accent !text-fg" : ""}`}>{g}</button>
              ))}
            </div>
          </fieldset>
          </>)}
          {err && <p role="alert" className="text-sm text-bad">{err}</p>}
          <button className="btn btn-primary justify-center" type="submit" disabled={busy}>
            {busy ? "One moment…" : login ? "Sign in" : "Create my passport"}
          </button>
          {live && (
            <button type="button" className="text-sm text-muted underline hover:text-fg" onClick={() => { setErr(""); setMode(login ? "join" : "login"); }}>
              {login ? "New here? Create an account" : "Already have an account? Sign in"}
            </button>
          )}
        </form>
      </section>

      <div className="grid content-start gap-6 md:order-last">
      <section aria-label="Your passport preview" className="relative">
        <div className="mb-3 flex items-center gap-2 text-sm text-muted"><LiquidLogo size={26} speed={0.4} /> Your passport takes shape as you type</div>
        <PassportCard name={name.trim() || "Your name"} handle={(name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "") || "you")} city={city.trim() || "Your city"} chapter={s.chapters.find((c) => c.id === chapter)?.name ?? "No chapter yet"} level={1} xp={0} rank={s.profiles.length + 1} total={s.profiles.length + 1} stamps={[]} verifyCode={null} />
      </section>
      <section aria-labelledby="demo" className="card p-6">
        <h2 id="demo" className="text-xl font-bold">Explore the demo</h2>
        <p className="mt-1 text-sm text-muted">Judges and visitors: jump in as a seeded demo user to see each role. All data here is demonstration data{live ? ", and what you change as a demo user stays on your device, so the shared database is never affected" : ""}.</p>
        <div className="mt-5 grid gap-3">
          <button className="btn justify-start !whitespace-normal text-left" onClick={() => demo("m-2", "/passport")}><User size={16} /> Try as Member <span className="text-muted">· Diya Patel</span></button>
          <button className="btn justify-start !whitespace-normal text-left" onClick={() => demo("m-3", "/team")}><User size={16} /> Try as Team member <span className="text-muted">· Kabir Singh, Head of Events</span></button>
          <button className="btn justify-start !whitespace-normal text-left" onClick={() => demo("m-1", "/admin")}><Shield size={16} /> Try as Admin <span className="text-muted">· full console</span></button>
          <button className="btn justify-start !whitespace-normal text-left" onClick={() => { actions.signOut(); router.push("/partners"); }}><Building2 size={16} /> Try as Partner <span className="text-muted">· no sign-in needed</span></button>
        </div>
        <p className="mt-5 text-xs text-muted">{live ? "Accounts are real: email sign-in on a shared database, with role-based security. Roles cannot be self-assigned." : "Connect Supabase to turn on real email sign-in with role-based security. Roles cannot be self-assigned."}</p>
      </section>
      </div>
    </div>
  );
}
