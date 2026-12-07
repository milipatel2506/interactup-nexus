"use client";
// Chrome liquid-metal brand mark. Uses the LiquidMetal shader from @paper-design/shaders-react (Apache-2.0),
// the production release of the paper-design/liquid-logo experiment, masked by /logo-mark.svg.
// Callers: src/components/Shell.tsx (header, small) and src/app/page.tsx (hero, large).
import { LiquidMetal } from "@paper-design/shaders-react";
import { useReducedMotion } from "framer-motion";

export function LiquidLogo({ size = 40, speed = 0.6, label = "InteractUp" }: { size?: number; speed?: number; label?: string }) {
  const reduce = useReducedMotion();
  return (
    <span role="img" aria-label={label} className="inline-block shrink-0" style={{ width: size * 1.1, height: size }}>
      <LiquidMetal
        image="/logo-mark.svg"
        width="100%"
        height="100%"
        colorBack="#00000000"
        colorTint="#9aa6ff"
        shape="none"
        repetition={2.2}
        softness={0.55}
        shiftRed={0.35}
        shiftBlue={-0.35}
        distortion={0.2}
        contour={0.55}
        angle={70}
        speed={reduce ? 0 : speed}
        fit="contain"
        scale={0.9}
      />
    </span>
  );
}
