"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { APPLICATION_KINDS } from "@/lib/content";
import { actions } from "@/lib/store";
import { z } from "zod";
import { Hero3D } from "@/components/Hero3D";

const TINTS: Record<string, [string, string]> = { ambassador: ["#7f8cff", "#bcd4ff"], volunteer: ["#3ec9a7", "#c8f5e8"], speaker: ["#ff7a45", "#ffd9b8"], mentor: ["#ffb020", "#ffe4a8"], nutrients: ["#a78bfa", "#e4d9ff"], cofounder: ["#2fb4d6", "#bfeefa"] };

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name"),
  email: z.string().trim().email("Enter a valid email"),
  city: z.string().trim().min(2, "Enter your city"),
  message: z.string().trim().min(10, "Tell us a little more (10+ characters)").max(1000),
});

export default function ApplyPage() {
  return <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-12"><div className="card h-96 animate-pulse" /></div>}><ApplyForm /></Suspense>;
}

function ApplyForm() {
  const param = useSearchParams().get("kind");
  const [kind, setKind] = useState<string>(APPLICATION_KINDS.some((k) => k.id === param) ? (param as string) : APPLICATION_KINDS[0].id);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [filled, setFilled] = useState(0);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse({ name: fd.get("name"), email: fd.get("email"), city: fd.get("city"), message: fd.get("message") });
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((i) => { errs[String(i.path[0])] = i.message; });
      setErrors(errs);
      return;
    }
    setErrors({});
    actions.submitApplication({ kind, ...parsed.data });
    setDone(true);
  };

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="card p-8" role="status">
          <CheckCircle2 className="mx-auto text-good" size={40} />
          <h1 className="mt-3 text-2xl font-bold">Application received</h1>
          <p className="mt-2 text-muted">Our team reviews every application. Demo build: it is saved in this browser and appears in the admin inbox.</p>
          <button className="btn mt-5" onClick={() => setDone(false)}>Submit another</button>
        </div>
      </div>
    );
  }

  const field = (name: string, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="grid gap-1 text-sm">{label}
      <input name={name} className="input" aria-invalid={!!errors[name]} aria-describedby={errors[name] ? `${name}-e` : undefined} {...props} />
      {errors[name] && <span id={`${name}-e`} role="alert" className="text-bad">{errors[name]}</span>}
    </label>
  );

  return (
    <div className="relative mx-auto max-w-3xl px-4 py-12">
      <Hero3D key={kind} variant="crystal" tint={TINTS[kind]?.[0]} tint2={TINTS[kind]?.[1]} className="!-right-24" />
      <h1 className="text-3xl font-bold">Apply</h1>
      <p className="mt-2 text-muted">One place for every programme. Pick what you want to join.</p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Application type">
        {APPLICATION_KINDS.map((k) => (
          <button key={k.id} type="button" role="radio" aria-checked={kind === k.id} onClick={() => setKind(k.id)} className={`card p-4 text-left ${kind === k.id ? "!border-accent" : ""}`}>
            <p className="font-semibold">{k.label}</p><p className="text-sm text-muted">{k.blurb}</p>
          </button>
        ))}
      </div>
      <form onSubmit={submit} onChange={(e) => { const fd = new FormData(e.currentTarget); setFilled(["name", "email", "city", "message"].filter((k) => String(fd.get(k) ?? "").trim().length > 1).length); }} noValidate className="card mt-6 grid gap-4 p-6">
        <div className="flex items-center gap-3 text-xs text-muted" aria-live="polite">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={filled * 25} aria-valuemin={0} aria-valuemax={100} aria-label="Form completion"><div className="h-full rounded-full bg-gradient-to-r from-accent to-accent-2 transition-[width] duration-500" style={{ width: `${filled * 25}%` }} /></div>
          <span>{filled === 4 ? "Ready to send" : `${filled}/4 done`}</span>
        </div>
        {field("name", "Full name", { autoComplete: "name" })}
        {field("email", "Email", { type: "email", autoComplete: "email" })}
        {field("city", "City")}
        <label className="grid gap-1 text-sm">Why do you want to join?
          <textarea name="message" rows={4} className="input" aria-invalid={!!errors.message} />
          {errors.message && <span role="alert" className="text-bad">{errors.message}</span>}
        </label>
        <button className="btn btn-primary justify-self-start">Submit application</button>
      </form>
    </div>
  );
}
