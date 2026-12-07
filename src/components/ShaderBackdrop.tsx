"use client";
// Full-page animated ShaderGradient (ruucm/shadergradient, MIT) with a preset per route:
// each section gets its own shape, motion and colour. One canvas, repainted by props, so pages stay light.
// Mounted by src/components/Shell.tsx. The CSS aurora in globals.css remains the no-WebGL fallback.
import { usePathname } from "next/navigation";
import { useReducedMotion } from "framer-motion";
import { useSyncExternalStore } from "react";
import { ShaderChunk } from "three";
import { ShaderGradient, ShaderGradientCanvas } from "@shadergradient/react";

// @shadergradient/react was written against three r169, whose shaders include this chunk; it was folded into
// other chunks in later releases. An empty stand-in lets those shaders compile (the chunk is only used for env-map lookups).
const chunks = ShaderChunk as unknown as Record<string, string>;
if (chunks.cube_uv_reflection_fragment === undefined) chunks.cube_uv_reflection_fragment = "";

type Preset = {
  type: "plane" | "waterPlane" | "sphere";
  color1: string; color2: string; color3: string;
  uSpeed: number; uStrength: number; uDensity: number; uFrequency: number; uAmplitude: number;
  rotationX: number; rotationY: number; rotationZ: number;
  positionX: number; positionY: number;
  cAzimuthAngle: number; cPolarAngle: number; cDistance: number; cameraZoom: number;
  brightness: number; reflection: number;
};

const base = { uSpeed: 0.25, uStrength: 3.2, uDensity: 1.2, uFrequency: 5.2, uAmplitude: 1, rotationX: 0, rotationY: 10, rotationZ: 50, positionX: -1.2, positionY: 0, cAzimuthAngle: 180, cPolarAngle: 90, cDistance: 3.6, cameraZoom: 1, brightness: 1.1, reflection: 0.1 };

// Palette follows the brand: deep ink, electric indigo, ice blue, with one warm accent per section.
export const PRESETS: Record<string, Preset> = {
  home: { ...base, type: "plane", color1: "#2a2fd8", color2: "#7da4ff", color3: "#150f3a" },
  atlas: { ...base, type: "waterPlane", color1: "#0b2a5b", color2: "#2fb4d6", color3: "#07111f", uSpeed: 0.18, uStrength: 1.6, uDensity: 1.4, uFrequency: 0, uAmplitude: 0, rotationX: 50, rotationZ: 0, positionX: 0, positionY: 0, cPolarAngle: 80, cDistance: 4, brightness: 1.05, reflection: 0.3 },
  events: { ...base, type: "plane", color1: "#ff5a36", color2: "#8a2bd9", color3: "#1b0f2e", uSpeed: 0.3, rotationZ: 130 },
  coach: { ...base, type: "sphere", color1: "#5b3df5", color2: "#e1b8ff", color3: "#0c0a1f", uSpeed: 0.22, uStrength: 1.2, uDensity: 1.1, rotationX: 0, rotationY: 0, rotationZ: 0, positionX: 0, cDistance: 2.6, cameraZoom: 9, cPolarAngle: 115 },
  streak: { ...base, type: "plane", color1: "#ffb020", color2: "#ff4e50", color3: "#1b0b1a", uSpeed: 0.35, uFrequency: 7, rotationZ: 20 },
  circles: { ...base, type: "waterPlane", color1: "#14876e", color2: "#8de6c9", color3: "#071a1a", uSpeed: 0.15, uFrequency: 0, uAmplitude: 0, uStrength: 1.8, rotationX: 50, rotationZ: 0, positionX: 0, cPolarAngle: 80, cDistance: 4, reflection: 0.3 },
  partners: { ...base, type: "plane", color1: "#c9ccd8", color2: "#5865f2", color3: "#10121c", uSpeed: 0.2, uStrength: 2.4, rotationZ: 80, brightness: 1 },
  studio: { ...base, type: "sphere", color1: "#9aa6ff", color2: "#6a5cff", color3: "#0b0b18", uSpeed: 0.2, uStrength: 1, rotationX: 0, rotationY: 0, rotationZ: 0, positionX: 0, cDistance: 2.6, cameraZoom: 9, cPolarAngle: 100 },
  launch: { ...base, type: "plane", color1: "#ff7a45", color2: "#ffd9a8", color3: "#1c1020", uSpeed: 0.28, rotationZ: 160 },
  passport: { ...base, type: "sphere", color1: "#3a3ff0", color2: "#2de2e6", color3: "#08091a", uSpeed: 0.25, uStrength: 1.4, rotationX: 0, rotationY: 0, rotationZ: 0, positionX: 0, cDistance: 2.6, cameraZoom: 9, cPolarAngle: 125 },
  quiet: { ...base, type: "plane", color1: "#232a6b", color2: "#4b5cc4", color3: "#0b0c18", uSpeed: 0.12, uStrength: 2.2, brightness: 0.9 },
};

// Light theme: the same shapes and motion, but with pastel versions of each page's colours so the day theme is as colourful as the night one.
const mix = (hex: string, w: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * w));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};
const pastel = (p: Preset): Preset => ({ ...p, color1: mix(p.color1, 0.2), color2: mix(p.color2, 0.38), color3: mix(p.color3, 0.82), brightness: 1.25, reflection: 0.05 });
// Day theme: the warm (red/orange) pages become a mix of blue and their own soft colours, moving like sea waves
// (the same water-plane shape the Atlas uses, with a pastel palette).
const SEA = ["type", "uSpeed", "uStrength", "uDensity", "uFrequency", "uAmplitude", "rotationX", "rotationZ", "positionX", "positionY", "cPolarAngle", "cDistance"] as const;
const LIGHT_COLORS: Partial<Record<keyof typeof PRESETS, [string, string, string]>> = {
  events: ["#8fc4ff", "#d3b4ff", "#fff0f6"], // blue + lavender + blush
  streak: ["#8fd0ff", "#ffd2a0", "#fff8e6"], // blue + gold + cream
  launch: ["#9ccbff", "#ffc9a6", "#fffaf0"], // blue + peach + cream
};

const subscribeTheme = (fn: () => void) => {
  const o = new MutationObserver(fn);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => o.disconnect();
};
const isLight = () => document.documentElement.getAttribute("data-theme") === "light";

export function presetFor(path: string): keyof typeof PRESETS {
  const seg = path.split("/")[1] ?? "";
  if (seg === "") return "home";
  if (seg === "atlas" || seg === "chapters" || seg === "impact") return "atlas";
  if (seg === "events" || seg === "gallery" || seg === "updates") return "events";
  if (seg === "coach") return "coach";
  if (seg === "streak") return "streak";
  if (seg === "circles" || seg === "startup") return "circles";
  if (seg === "partners") return "partners";
  if (seg === "studio") return "studio";
  if (seg === "launch" || seg === "apply" || seg === "committee") return "launch";
  if (seg === "passport" || seg === "verify") return "passport";
  return "quiet";
}

export function ShaderBackdrop() {
  const path = usePathname();
  const reduce = useReducedMotion();
  const light = useSyncExternalStore(subscribeTheme, isLight, () => false);
  const key = presetFor(path);
  const base = PRESETS[key];
  const lc = LIGHT_COLORS[key];
  const seaShape = lc ? Object.fromEntries(SEA.map((k) => [k, PRESETS.atlas[k]])) : {};
  const p = light ? { ...pastel(base), ...seaShape, ...(lc ? { color1: lc[0], color2: lc[1], color3: lc[2] } : {}) } : base;
  return (
    <div aria-hidden className="shader-backdrop pointer-events-none fixed inset-0 -z-10">
      <ShaderGradientCanvas style={{ position: "absolute", inset: 0 }} pixelDensity={1} fov={45} pointerEvents="none">
        <ShaderGradient
          control="props"
          {...p}
          animate={reduce ? "off" : "on"}
          range="disabled"
          lightType="3d"
          envPreset="city"
          grain={light ? "off" : "on"}
          zoomOut={false}
          enableTransition={false}
        />
      </ShaderGradientCanvas>
    </div>
  );
}
