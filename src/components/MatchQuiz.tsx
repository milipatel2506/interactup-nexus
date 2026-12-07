"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { COMMITMENTS, PRIORITIES, PROFILES, recommend, type Answers } from "@/lib/quiz";

const STEPS = [
  { q: "What is your current profile?", options: PROFILES, key: "profile" as const },
  { q: "What is your highest upskilling priority?", options: PRIORITIES, key: "priority" as const },
  { q: "How much time can you commit?", options: COMMITMENTS, key: "commitment" as const },
];

export function MatchQuiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const done = step >= STEPS.length;
  const current = STEPS[step];

  const pick = (i: number) => {
    setAnswers({ ...answers, [current.key]: i });
    setStep(step + 1);
  };
  const results = done ? recommend(answers as Answers) : [];

  return (
    <section className="card p-6" aria-labelledby="quiz-h">
      <h2 id="quiz-h" className="text-xl font-semibold">Find your perfect initiative</h2>
      {!done ? (
        <>
          <p className="mt-1 text-sm text-muted" aria-live="polite">Step {step + 1} of {STEPS.length}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden><div className="h-full bg-accent transition-[width] duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
          <p className="mt-5 font-medium">{current.q}</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {current.options.map((o, i) => <button key={o} className="btn justify-start" onClick={() => pick(i)}>{o}</button>)}
          </div>
          {step > 0 && <button className="mt-4 text-sm text-muted underline" onClick={() => setStep(step - 1)}>Back</button>}
        </>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted">Your curated initiatives</p>
          <ol className="mt-4 grid gap-3">
            {results.map((r, i) => (
              <li key={r.initiative.id} className="rounded-xl border border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{i + 1}. {r.initiative.name}</p>
                    <p className="mt-1 text-sm text-muted">{r.initiative.blurb}</p>
                    <ul className="mt-2 grid gap-0.5 text-xs text-muted">{r.reasons.map((x) => <li key={x}>• {x}</li>)}</ul>
                  </div>
                  <span className="text-xl font-extrabold">{r.score}%</span>
                </div>
                <Link href={r.initiative.href} className="mt-3 inline-flex items-center gap-1 text-sm text-accent-2">Explore <ArrowRight size={14} /></Link>
              </li>
            ))}
          </ol>
          <button className="btn mt-4" onClick={() => { setStep(0); setAnswers({}); }}><RotateCcw size={14} /> Retake</button>
        </>
      )}
    </section>
  );
}
