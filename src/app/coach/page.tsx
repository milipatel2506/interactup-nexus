"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Award, Mic, Printer, RefreshCw, Square } from "lucide-react";
import { certificateFor, type CoachFeedback } from "@/lib/coach";
import { currentTopic, nextTopic, serverTopic, subscribeTopic } from "@/lib/topicDeck";
import { actions, selectMe, useStore } from "@/lib/store";
import { Hero3D } from "@/components/Hero3D";

const DURATION = 30;

// Minimal typings for the browser Web Speech API (not in the default TS DOM lib).
interface SpeechResultList { length: number; [i: number]: { 0: { transcript: string }; isFinal: boolean } }
interface Recognition {
  continuous: boolean; interimResults: boolean; lang: string;
  onresult: ((e: { results: SpeechResultList }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void; stop(): void;
}
type RecognitionCtor = new () => Recognition;
const getRecognition = (): RecognitionCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
};

const noopSubscribe = () => () => {};

type Phase = "idle" | "recording" | "scoring" | "done";

export default function CoachPage() {
  const s = useStore();
  const me = selectMe(s);
  const [phase, setPhase] = useState<Phase>("idle");
  const [left, setLeft] = useState(DURATION);
  const [transcript, setTranscript] = useState("");
  const [err, setErr] = useState("");
  const [result, setResult] = useState<CoachFeedback | null>(null);
  const [code, setCode] = useState<string | null>(null);
  const rec = useRef<Recognition | null>(null);
  const topic = useSyncExternalStore(subscribeTopic, currentTopic, serverTopic);
  const canSpeak = useSyncExternalStore(noopSubscribe, () => getRecognition() !== null, () => false);

  const finish = async () => {
    rec.current?.stop(); rec.current = null;
    setPhase("scoring");
    const text = transcript.trim();
    const spent = Math.max(1, DURATION - Math.max(left, 0));
    try {
      const res = await fetch("/api/coach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ topic, transcript: text, seconds: spent }) });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as CoachFeedback;
      setResult(data);
      if (me && text.split(/\s+/).length >= 8) {
        const cert = certificateFor(me.full_name, data.scores);
        setCode(actions.recordSpeak({ topic, level: cert.level, fluency: data.scores.fluency, relevance: data.scores.relevance }));
      }
      setPhase("done");
    } catch {
      setErr("The coach could not score this right now. Please try again.");
      setPhase("idle");
    }
  };
  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; });

  useEffect(() => {
    if (phase !== "recording") return;
    const id = window.setInterval(() => {
      setLeft((n) => {
        if (n <= 1) { window.clearInterval(id); window.setTimeout(() => void finishRef.current(), 0); return 0; }
        return n - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  const start = () => {
    setErr(""); setResult(null); setCode(null); setLeft(DURATION); setTranscript("");
    const Ctor = getRecognition();
    if (Ctor) {
      const r = new Ctor();
      r.continuous = true; r.interimResults = true; r.lang = "en-IN";
      r.onresult = (e) => {
        let text = "";
        for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript + " ";
        setTranscript(text.trim());
      };
      r.onerror = (e) => { if (e.error === "not-allowed") setErr("Microphone access was blocked. You can type your answer instead."); };
      try { r.start(); rec.current = r; } catch { /* already started */ }
    }
    setPhase("recording");
  };

  const cert = result && me ? certificateFor(me.full_name, result.scores) : null;

  return (
    <div className="relative mx-auto max-w-4xl px-4 py-12">
      <Hero3D variant="orb" tint="#7a5cff" tint2="#e1b8ff" />
      <h1 className="text-3xl font-bold">Speak Booth</h1>
      <p className="mt-2 max-w-2xl text-muted">Thirty seconds. One surprise topic. Honest feedback on pace, filler words and relevance, and a certificate you can share and verify.</p>

      <section className="card mt-8 p-6" aria-labelledby="topic">
        <p className="text-sm text-muted">Your topic</p>
        <h2 id="topic" className="mt-1 text-2xl font-semibold">{topic}</h2>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {phase === "recording" ? (
            <button className="btn btn-primary" onClick={() => void finish()}><Square size={16} /> Stop and score</button>
          ) : (
            <button className="btn btn-primary" onClick={() => { if (phase === "done") nextTopic(); start(); }} disabled={phase === "scoring"}><Mic size={16} /> {phase === "done" ? "Try a new question" : "Start speaking"}</button>
          )}
          <button className="btn" disabled={phase === "recording" || phase === "scoring"} onClick={nextTopic}><RefreshCw size={16} /> New topic</button>
          <span className="text-3xl font-extrabold tabular-nums" role="timer" aria-live="off">{Math.max(left, 0)}s</span>
          {phase === "recording" && (
            <span className="flex h-8 items-end gap-1" aria-hidden>
              {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="w-1 animate-pulse rounded bg-accent-2" style={{ height: `${40 + ((i * 37) % 60)}%`, animationDelay: `${i * 90}ms` }} />)}
            </span>
          )}
        </div>
        {!canSpeak && <p className="mt-3 text-sm text-muted">Your browser has no speech recognition. Type your answer below, then press Stop and score.</p>}
        {err && <p role="alert" className="mt-3 text-sm text-bad">{err}</p>}

        <label className="mt-5 grid gap-1 text-sm">Live transcript {canSpeak ? "(you can edit before scoring)" : "(type your answer)"}
          <textarea className="input" rows={4} value={transcript} onChange={(e) => setTranscript(e.target.value)} disabled={phase === "scoring"} placeholder="Your words appear here as you speak." />
        </label>
        <p className="mt-2 text-xs text-muted">Privacy: audio is processed by your browser. Only the text transcript is sent for scoring and is not stored.</p>
      </section>

      {phase === "scoring" && <p role="status" className="mt-6 text-muted">Scoring your talk…</p>}

      {result && phase === "done" && (
        <section className="mt-6 grid gap-6" aria-labelledby="score">
          <div className="card p-6">
            <div className="flex items-center justify-between">
              <h2 id="score" className="text-xl font-semibold">Scorecard</h2>
              <span className="chip">{result.source === "ai" ? "Claude coach" : "Built-in analysis"}</span>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
              {([["Fluency", result.scores.fluency], ["Relevance", result.scores.relevance], ["Words / min", result.scores.wpm], ["Filler words", result.scores.fillers]] as const).map(([l, v]) => (
                <div key={l} className="rounded-xl border border-line p-3"><dd className="text-3xl font-extrabold">{v}</dd><dt className="text-sm text-muted">{l}</dt></div>
              ))}
            </dl>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div><h3 className="font-semibold text-good">What worked</h3><ul className="mt-2 grid gap-1 text-sm">{result.strengths.map((x) => <li key={x}>• {x}</li>)}</ul></div>
              <div><h3 className="font-semibold text-warn">Work on next</h3><ul className="mt-2 grid gap-1 text-sm">{result.improvements.map((x) => <li key={x}>• {x}</li>)}</ul></div>
            </div>
            <p className="mt-5 rounded-xl bg-surface-2 p-3 text-sm"><span className="font-semibold">Next step:</span> {result.nextStep}</p>
          </div>

          {cert && code ? (
            <div className="card p-6 text-center print:border-2" aria-labelledby="cert">
              <Award className="mx-auto text-warn" size={36} />
              <h2 id="cert" className="mt-2 text-xl font-semibold">Certificate of {cert.level}</h2>
              <p className="mt-2 text-lg">{me?.full_name}</p>
              <p className="text-sm text-muted">completed the 30 second Speak Booth on “{topic}”</p>
              <p className="chip mt-4">{code}</p>
              <div className="mt-4 flex justify-center gap-3 print:hidden">
                <button className="btn" onClick={() => window.print()}><Printer size={16} /> Print or save</button>
                <Link className="btn" href={`/verify/${code}`}>Verification page</Link>
              </div>
            </div>
          ) : (
            <p className="card p-4 text-sm text-muted">{me ? "Speak for at least a few sentences to earn a certificate." : <><Link href="/signin" className="text-accent-2 underline">Sign in</Link> to earn XP and a verifiable certificate for your talks.</>}</p>
          )}
        </section>
      )}
    </div>
  );
}
