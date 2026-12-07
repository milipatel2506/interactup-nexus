"use client";
// Holographic passport: 3D tilt card with a pointer-following foil, event stamps and a flip side with a verify QR.
// Caller: src/app/passport/page.tsx. Pure presentation; reads everything from props.
import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { RotateCw } from "lucide-react";

export interface Stamp { id: string; title: string; date: string }
export interface PassportCardProps { name: string; handle: string; city: string; chapter: string; level: number; xp: number; rank: number; total: number; stamps: Stamp[]; verifyCode: string | null }

const hash = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
const initials = (t: string) => t.split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "IU";

export function PassportCard(p: PassportCardProps) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (!p.verifyCode) return;
    let live = true;
    QRCode.toString(`${window.location.origin}/verify/${p.verifyCode}`, { type: "svg", margin: 1, width: 150, color: { dark: "#0b0b14", light: "#ffffff" } })
      .then((svg) => { if (live) setQr(svg); })
      .catch(() => { if (live) setQr(null); });
    return () => { live = false; };
  }, [p.verifyCode]);

  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || reduce || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty("--rx", `${((0.5 - y) * 14).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${((x - 0.5) * 18).toFixed(2)}deg`);
    el.style.setProperty("--px", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--py", `${(y * 100).toFixed(1)}%`);
  };
  const reset = () => { ["--rx", "--ry"].forEach((k) => ref.current?.style.setProperty(k, "0deg")); };

  const face = "absolute inset-0 overflow-hidden rounded-3xl border border-white/15 p-6 [backface-visibility:hidden]";
  const bg = "linear-gradient(135deg, #1b1442 0%, #0d1433 55%, #07202e 100%)";

  return (
    <div className="mx-auto w-full max-w-[460px]">
      <div ref={ref} onPointerMove={onMove} onPointerLeave={reset} className="[perspective:1100px]" style={{ ["--rx" as string]: "0deg", ["--ry" as string]: "0deg", ["--px" as string]: "50%", ["--py" as string]: "50%" }}>
        <div className="relative aspect-[1.586/1] transition-transform duration-200 ease-out [transform-style:preserve-3d]" style={{ transform: "rotateX(var(--rx)) rotateY(var(--ry))" }}>
          <motion.div className="absolute inset-0 [transform-style:preserve-3d]" animate={{ rotateY: flipped ? 180 : 0 }} transition={{ duration: reduce ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}>
            {/* Front */}
            <div className={`${face} text-white shadow-[0_30px_80px_-30px_rgba(124,92,255,0.7)]`} style={{ background: bg }} aria-hidden={flipped}>
              <div aria-hidden className="pointer-events-none absolute inset-0 opacity-50 mix-blend-color-dodge" style={{ background: "radial-gradient(circle at var(--px) var(--py), rgba(255,255,255,0.55), transparent 38%), conic-gradient(from 210deg at var(--px) var(--py), #ff6ec7, #7c5cff, #22d3ee, #34d399, #fbbf24, #ff6ec7)" }} />
              <div className="relative flex h-full flex-col justify-between">
                <div className="flex items-start justify-between">
                  <span className="text-lg font-extrabold tracking-tight">Interact<span className="text-gradient">Up</span></span>
                  <span className="rounded-full border border-white/25 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-widest">Passport</span>
                </div>
                <div>
                  <p className="text-2xl font-bold leading-tight sm:text-3xl">{p.name}</p>
                  <p className="mt-0.5 text-xs text-white/70">@{p.handle} · {p.city}</p>
                  <p className="mt-0.5 text-xs text-white/70">{p.chapter}</p>
                </div>
                <dl className="grid grid-cols-3 gap-2 text-center">
                  {([["Level", p.level], ["XP", p.xp], ["Rank", `#${p.rank}`]] as const).map(([l, v]) => (
                    <div key={l} className="rounded-xl bg-white/10 py-1.5 backdrop-blur"><dd className="text-lg font-extrabold">{v}</dd><dt className="text-xs uppercase tracking-wider text-white/60">{l}</dt></div>
                  ))}
                </dl>
              </div>
            </div>
            {/* Back */}
            <div className={`${face} text-white`} style={{ background: bg, transform: "rotateY(180deg)" }} aria-hidden={!flipped}>
              <div className="flex h-full items-center gap-4">
                <div className="grid shrink-0 place-items-center rounded-2xl bg-white p-2">
                  {qr ? <div className="size-[120px] sm:size-[150px] [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: qr }} role="img" aria-label="QR code that opens your latest certificate verification page" />
                    : <div className="grid size-[120px] place-items-center text-center text-xs text-black/60 sm:size-[150px]">Earn a certificate to unlock your verify QR</div>}
                </div>
                <div className="min-w-0 text-xs text-white/80">
                  <p className="text-sm font-bold text-white">Scan to verify</p>
                  <p className="mt-1">{p.verifyCode ? `Opens the public page for ${p.verifyCode}.` : "Attend an event or finish a Speak Booth to get a code."}</p>
                  <p className="mt-2 text-white/60">Rank #{p.rank} of {p.total} · {p.stamps.length} stamp{p.stamps.length === 1 ? "" : "s"}</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <p className="text-xs text-muted">Move your pointer over the card</p>
        <button data-sound="flip" className="btn !py-1.5 text-sm" onClick={() => setFlipped((f) => !f)} aria-pressed={flipped}><RotateCw size={14} /> {flipped ? "Show front" : "Flip card"}</button>
      </div>

      <section aria-label="Event stamps" className="mt-6">
        <h2 className="text-sm font-semibold">Stamps</h2>
        {p.stamps.length === 0 ? <p className="mt-2 text-sm text-muted">Attend an event and it is stamped here.</p> : (
          <ul className="mt-3 flex flex-wrap gap-4">
            {p.stamps.map((s, i) => (
              <motion.li key={s.id} initial={reduce ? false : { opacity: 0, scale: 1.8, rotate: -25 }} animate={{ opacity: 1, scale: 1, rotate: (hash(s.id) % 21) - 10 }} transition={{ delay: 0.3 + i * 0.18, type: "spring", stiffness: 260, damping: 16 }} title={`${s.title} · ${s.date}`}
                className="grid size-20 place-items-center rounded-full border-2 border-dashed border-accent-2/70 text-center text-accent-2">
                <span><span className="block text-lg font-extrabold leading-none">{initials(s.title)}</span><span className="block text-xs uppercase tracking-wider">{s.date}</span></span>
              </motion.li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
