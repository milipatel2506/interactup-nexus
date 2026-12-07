"use client";
// Signature 3D object for a page header: chrome orb, torus knot, glass crystal, node cluster or a ring of glass tiles.
// Built with react-three-fiber + drei. Lighting is generated locally (Lightformers), so nothing is fetched at runtime.
// Callers: page headers in src/app/**/page.tsx. Decorative only (aria-hidden), pointer-events off, hidden on small screens,
// paused when off screen, and frozen when the visitor prefers reduced motion.
import dynamic from "next/dynamic";
import { useInView, useReducedMotion } from "framer-motion";
import { useRef } from "react";

export type HeroVariant = "orb" | "knot" | "crystal" | "cluster" | "ring" | "bubble";
export interface Hero3DProps { variant: HeroVariant; tint?: string; tint2?: string; className?: string }

const Scene = dynamic(() => import("./Hero3DScene"), { ssr: false });

export function Hero3D({ variant, tint = "#7f8cff", tint2 = "#bcd4ff", className = "" }: Hero3DProps) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { margin: "100px" });
  const reduce = useReducedMotion() ?? false;
  return (
    <div ref={ref} aria-hidden className={`pointer-events-none absolute -top-4 right-0 -z-[5] hidden aspect-square w-[min(32vw,380px)] md:block ${className}`}>
      <Scene variant={variant} tint={tint} tint2={tint2} active={visible} reduce={reduce} />
    </div>
  );
}
