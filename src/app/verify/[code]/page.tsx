"use client";
import Link from "next/link";
import { Suspense, use, useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LiquidLogo } from "@/components/LiquidLogo";
import { play } from "@/lib/sound";
import { BadgeCheck, ShieldX } from "lucide-react";
import { useStore } from "@/lib/store";
import { VAULT_KINDS } from "@/lib/team";

export default function VerifyPage({ params }: { params: Promise<{ code: string }> }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-xl px-4 py-20"><div className="card h-72 animate-pulse" aria-label="Checking certificate" /></div>}>
      <Verify params={params} />
    </Suspense>
  );
}

function Verify({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const s = useStore();
  const reg = s.registrations.find((r) => r.certificate_code === code && r.status === "attended");
  const member = reg ? s.profiles.find((p) => p.id === reg.member_id) : undefined;
  const event = reg ? s.events.find((e) => e.id === reg.event_id) : undefined;
  const speak = s.speaks.find((c) => c.code === code);
  const speaker = speak ? s.profiles.find((p) => p.id === speak.member_id) : undefined;
  const vdoc = s.vault.find((v) => v.code === code && v.status === "issued");
  const vowner = vdoc ? s.profiles.find((p) => p.id === vdoc.member_id) : undefined;
  const vtitle = vdoc ? VAULT_KINDS.find((k) => k.id === vdoc.kind)?.label : undefined;
  const vteam = vdoc ? s.team.find((t) => t.member_id === vdoc.member_id) : undefined;

  const ok = Boolean((reg && member && event) || (speak && speaker) || (vdoc && vowner && vtitle));
  const reduce = useReducedMotion();
  const [scanned, setScanned] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => { setScanned(true); play(ok ? "stamp" : "error"); }, reduce ? 250 : 1700);
    return () => clearTimeout(t);
  }, [ok, reduce]);

  if (!scanned) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <div className="glass-bar relative grid place-items-center overflow-hidden !rounded-[32px] p-10 text-center" role="status" aria-label="Checking certificate">
          <LiquidLogo size={120} speed={1.2} />
          <p className="mt-4 font-mono text-sm text-muted">{code}</p>
          <p className="mt-1 text-sm">Checking the record…</p>
          <motion.div aria-hidden className="absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-[color-mix(in_srgb,var(--accent-2)_35%,transparent)] to-transparent" initial={{ top: "-30%" }} animate={{ top: "110%" }} transition={{ duration: 1.4, ease: "easeInOut", repeat: Infinity }} />
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-20">
      <motion.div initial={reduce ? false : { scale: 1.06, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", bounce: 0.25, duration: 0.5 }} className="card p-8 text-center">
        {ok && <div className="mb-2 flex justify-center"><LiquidLogo size={64} speed={0.5} /></div>}
        {reg && member && event ? (
          <>
            <BadgeCheck className="mx-auto text-good" size={44} />
            <h1 className="mt-4 text-2xl font-bold">Certificate verified</h1>
            <p className="mt-4 text-muted">This confirms that</p>
            <p className="text-2xl font-extrabold">{member.full_name}</p>
            <p className="mt-2 text-muted">attended</p>
            <p className="text-lg font-semibold">{event.title}</p>
            <p className="mt-2 text-sm text-muted">{new Date(event.starts_at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
            <p className="chip mt-5">{code}</p>
          </>
        ) : speak && speaker ? (
          <>
            <BadgeCheck className="mx-auto text-good" size={44} />
            <h1 className="mt-4 text-2xl font-bold">Certificate verified</h1>
            <p className="mt-4 text-muted">This confirms that</p>
            <p className="text-2xl font-extrabold">{speaker.full_name}</p>
            <p className="mt-2 text-muted">completed the 30 second Speak Booth with a result of</p>
            <p className="text-lg font-semibold">{speak.level}</p>
            <p className="mt-2 text-sm text-muted">Topic: {speak.topic}</p>
            <p className="text-sm text-muted">{new Date(speak.at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
            <p className="chip mt-5">{code}</p>
          </>
        ) : vdoc && vowner && vtitle ? (
          <>
            <BadgeCheck className="mx-auto text-good" size={44} />
            <h1 className="mt-4 text-2xl font-bold">Document verified</h1>
            <p className="mt-4 text-muted">InteractUp issued a</p>
            <p className="text-lg font-semibold">{vtitle}</p>
            <p className="mt-2 text-muted">to</p>
            <p className="text-2xl font-extrabold">{vowner.full_name}</p>
            {vteam && <p className="mt-2 text-sm text-muted">{vteam.title}, tenure {vteam.tenure}</p>}
            <p className="mt-2 text-sm text-muted">Issued {new Date(vdoc.at).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
            <p className="chip mt-5">{code}</p>
          </>
        ) : (
          <>
            <ShieldX className="mx-auto text-bad" size={44} />
            <h1 className="mt-4 text-2xl font-bold">We couldn&apos;t verify this code</h1>
            <p className="mt-2 text-muted">Check the code for typos. Codes look like <span className="font-mono">IU-0ABC123</span>.</p>
          </>
        )}
        <Link href="/" className="btn mt-6">Back to InteractUp</Link>
      </motion.div>
      <p className="mt-3 text-center text-xs text-muted">Demo build: verification checks demo records stored in this browser.</p>
    </div>
  );
}
