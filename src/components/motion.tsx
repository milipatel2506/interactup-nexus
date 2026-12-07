"use client";
// Shared motion kit. Callers: src/app/page.tsx, src/components/Shell.tsx, src/app/template.tsx.
// Every primitive degrades to static content when the user prefers reduced motion.
import { animate, motion, useInView, useReducedMotion, useScroll, useSpring, type HTMLMotionProps } from "framer-motion";
import { useEffect, useRef, useState } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Fade and rise when scrolled into view. */
export function Reveal({ children, delay = 0, y = 28, className, ...rest }: { delay?: number; y?: number } & HTMLMotionProps<"div">) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, delay, ease: EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Headline that reveals word by word. `parts` lets the tail use the gradient style. */
export function WordReveal({ parts, className, delay = 0.1 }: { parts: { text: string; gradient?: boolean }[]; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  let i = 0;
  return (
    <span className={className}>
      {parts.flatMap((p) =>
        p.text.split(" ").filter(Boolean).map((w) => {
          const idx = i++;
          return (
            <span key={`${idx}-${w}`} className="inline-block overflow-hidden pb-[0.25em] -mb-[0.13em] align-bottom">
              <motion.span
                className={`inline-block ${p.gradient ? "text-gradient" : ""}`}
                initial={reduce ? false : { y: "110%", opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.9, delay: delay + idx * 0.06, ease: EASE }}
              >
                {w}&nbsp;
              </motion.span>
            </span>
          );
        }),
      )}
    </span>
  );
}

/** Number that counts up the first time it is visible. Server and no-motion render show the final value. */
export function CountUp({ to, suffix = "", locale = "en-IN" }: { to: number; suffix?: string; locale?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const reduce = useReducedMotion();
  const [v, setV] = useState(to);
  useEffect(() => {
    if (!inView || reduce) return;
    const c = animate(0, to, { duration: 1.6, ease: EASE, onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, reduce, to]);
  return <span ref={ref}>{v.toLocaleString(locale)}{suffix}</span>;
}

/** 3D tilt that follows the pointer. Skipped on touch and for reduced motion. */
export function Tilt({ children, className, max = 7 }: { children: React.ReactNode; className?: string; max?: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || reduce || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg) translateZ(0)`;
  };
  const reset = () => { if (ref.current) ref.current.style.transform = ""; };
  return (
    <div ref={ref} onPointerMove={onMove} onPointerLeave={reset} className={className} style={{ transition: "transform .35s cubic-bezier(.22,1,.36,1)", transformStyle: "preserve-3d" }}>
      {children}
    </div>
  );
}

/** Thin gradient bar showing page scroll progress. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const x = useSpring(scrollYProgress, { stiffness: 120, damping: 24, mass: 0.2 });
  return <motion.div aria-hidden style={{ scaleX: x, transformOrigin: "0 50%" }} className="fixed inset-x-0 top-0 z-[60] h-[3px] bg-gradient-to-r from-accent via-accent-2 to-accent-3" />;
}

/** Writes pointer position onto the hovered .card so its CSS spotlight follows the cursor. */
export function PointerGlow() {
  useEffect(() => {
    let raf = 0;
    let ready = false; // writing styles onto server-rendered cards before React hydrates them causes a hydration mismatch
    const arm = window.setTimeout(() => { ready = true; }, 3500);
    const onMove = (e: PointerEvent) => {
      if (!ready || e.pointerType !== "mouse") return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const card = (e.target as Element | null)?.closest<HTMLElement>(".card, .btn");
        if (!card) return;
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - r.left}px`);
        card.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    return () => { document.removeEventListener("pointermove", onMove); cancelAnimationFrame(raf); window.clearTimeout(arm); };
  }, []);
  return null;
}
