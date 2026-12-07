"use client";
// The WebGL scene for the Growth Universe: a glowing INTERACTUP core, six orbiting planets (each with its own personality),
// drifting stars and nebula, and a camera that glides to whatever the page wants to show.
// Caller: GalaxyExperience.tsx (dynamic import, ssr off). Reads PLANETS from ./data. Writes nothing outside the canvas.
// The page drives the scene through plain props; a ref copy is read inside useFrame so nothing re-renders per frame.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, Sparkles } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { PLANETS, type PlanetDef, type PlanetId } from "./data";

export interface SceneUI {
  mode: "intro" | "galaxy" | "story";
  selected: PlanetId | null;
  hovered: PlanetId | null;
  chapterPlanet: PlanetId | null;
  chapterSide: 1 | -1; // 1: chapter text sits on the right, so the planet sits on the left
  chapterTint: string;
  reduce: boolean;
  guide: PlanetId | null; // the planet the Cosmic Guide is steering the visitor towards
}
export interface SceneProps extends SceneUI {
  light?: boolean; // day theme: transparent canvas so the CSS aurora shows through
  warp: MutableRefObject<{ v: number }>;
  active: boolean;
  onHover: (id: PlanetId | null) => void;
  onSelect: (id: PlanetId | null) => void;
}
type UIRef = MutableRefObject<SceneUI>;
interface Act { hover: number; sel: number; dim: number }

const damp = THREE.MathUtils.damp;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOutBack = (t: number) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

/* ---------- procedural planet surfaces ---------- */
function hash(x: number, y: number) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x: number, y: number, px: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const w = (i: number) => ((i % px) + px) % px;
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(l(hash(w(xi), yi), hash(w(xi + 1), yi), u), l(hash(w(xi), yi + 1), hash(w(xi + 1), yi + 1), u), v);
}
/** Fractal noise that tiles horizontally (period px) so the planet has no seam. */
function fbm(x: number, y: number, px: number, oct = 4) {
  let a = 0.5, s = 0, f = 1;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, px * f); a *= 0.5; f *= 2; }
  return s;
}
type Style = "bands" | "marble" | "swirl" | "grid" | "clouds" | "smooth" | "core";
const STYLE: Record<string, Style> = { voice: "bands", connect: "marble", achieve: "swirl", build: "grid", explore: "clouds", lead: "smooth", core: "core" };
const hex = (c: string) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const texCache = new Map<string, THREE.CanvasTexture>();

function planetTexture(id: string, c1: string, c2: string): THREE.CanvasTexture {
  const hit = texCache.get(id);
  if (hit) return hit;
  const W = 512, H = 256;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d");
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  texCache.set(id, tex);
  if (!ctx) return tex;
  const img = ctx.createImageData(W, H);
  const A = hex(c1), B = hex(c2), style = STYLE[id];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H;
      let n = 0;
      if (style === "bands") n = fbm(u * 3, v * 14, 3) * 0.7 + 0.3 * (0.5 + 0.5 * Math.sin(v * 44 + fbm(u * 3, v * 6, 3, 3) * 6));
      else if (style === "marble") { const q = fbm(u * 4, v * 4, 4); n = fbm(u * 5 + q * 2, v * 5 + q * 2, 5); }
      else if (style === "swirl") { const q = fbm(u * 3, v * 5, 3, 3); n = fbm(u * 3 + q * 1.5, v * 7 + q * 3, 3); }
      else if (style === "grid") { n = fbm(u * 4, v * 4, 4, 5); if (x % 32 < 2 || y % 32 < 2) n = n * 0.7 + 0.3; }
      else if (style === "clouds") n = clamp01((fbm(u * 6, v * 3, 6, 5) - 0.35) * 2.2);
      else if (style === "smooth") n = fbm(u * 2, v * 3, 2, 3) * 0.6 + 0.2;
      else { const q = fbm(u * 3, v * 3, 3, 3); n = Math.pow(fbm(u * 4 + q * 2, v * 4 + q * 2, 4, 5), 1.7) * 1.8; }
      n = clamp01(n);
      const i = (y * W + x) * 4;
      img.data[i] = A[0] + (B[0] - A[0]) * n;
      img.data[i + 1] = A[1] + (B[1] - A[1]) * n;
      img.data[i + 2] = A[2] + (B[2] - A[2]) * n;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  tex.needsUpdate = true;
  return tex;
}

let glowTex: THREE.CanvasTexture | null = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const ctx = cv.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,0.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  }
  glowTex = new THREE.CanvasTexture(cv);
  return glowTex;
}
let rayTex: THREE.CanvasTexture | null = null;
function rayTexture() {
  if (rayTex) return rayTex;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const ctx = cv.getContext("2d");
  if (ctx) {
    for (let i = 0; i < 14; i++) {
      ctx.save(); ctx.translate(128, 128); ctx.rotate((i / 14) * Math.PI * 2);
      const g = ctx.createLinearGradient(0, 0, 124, 0);
      g.addColorStop(0, "rgba(255,255,255,0.9)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(124, -0.6); ctx.lineTo(124, 0.6); ctx.lineTo(0, 3); ctx.fill();
      ctx.restore();
    }
  }
  rayTex = new THREE.CanvasTexture(cv);
  return rayTex;
}

function atmoParams(color: string) {
  return {
    uniforms: { c: { value: new THREE.Color(color) }, k: { value: 1 } },
    vertexShader: "varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying vec3 vN; uniform vec3 c; uniform float k; void main(){ float i = pow(max(0.0, 0.62 - dot(vN, vec3(0.0, 0.0, 1.0))), 3.5); gl_FragColor = vec4(c, clamp(i, 0.0, 1.0) * k); }",
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide,
  };
}

/** Window-level pointer in -1..1, so cursor parallax works without capturing events. */
function usePointer() {
  const p = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const on = (e: PointerEvent) => { p.current.x = (e.clientX / window.innerWidth) * 2 - 1; p.current.y = -((e.clientY / window.innerHeight) * 2 - 1); };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, []);
  return p;
}

/* ---------- backdrop: stars and nebula ---------- */
function StarField({ ui, count }: { ui: UIRef; count: number }) {
  const g = useRef<THREE.Group>(null);
  const pointer = usePointer();
  const [positions, colors] = useMemo(() => {
    let s = 20260507;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const p = new Float32Array(count * 3), c = new Float32Array(count * 3);
    const palette = [[1, 1, 1], [0.7, 0.8, 1], [0.8, 0.7, 1], [0.6, 0.95, 1]];
    for (let i = 0; i < count; i++) {
      const r = 45 + rnd() * 90, th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1);
      p[i * 3] = r * Math.sin(ph) * Math.cos(th); p[i * 3 + 1] = r * Math.cos(ph); p[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const k = palette[Math.floor(rnd() * palette.length)], b = 0.5 + rnd() * 0.5;
      c[i * 3] = k[0] * b; c[i * 3 + 1] = k[1] * b; c[i * 3 + 2] = k[2] * b;
    }
    return [p, c];
  }, [count]);
  useFrame((_, dt) => {
    const o = g.current;
    if (!o) return;
    const m = ui.current.reduce ? 0 : 1;
    o.rotation.y += dt * 0.006 * m;
    o.rotation.x = damp(o.rotation.x, -pointer.current.y * 0.05 * m, 2, dt);
    o.rotation.z = damp(o.rotation.z, pointer.current.x * 0.03 * m, 2, dt);
  });
  return (
    <group ref={g}>
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial size={0.55} sizeAttenuation vertexColors transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </group>
  );
}

const NEBULA: { p: [number, number, number]; s: number; base: string }[] = [
  { p: [-34, 10, -55], s: 90, base: "#3a1a8f" }, { p: [40, -6, -60], s: 80, base: "#0b3a8f" }, { p: [0, 30, -75], s: 90, base: "#6a1fa0" },
];
function Nebula({ ui }: { ui: UIRef }) {
  const mats = useRef<(THREE.SpriteMaterial | null)[]>([]);
  const tmp = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    NEBULA.forEach((n, i) => {
      const m = mats.current[i];
      if (!m) return;
      tmp.set(i === 0 && ui.current.mode === "story" ? ui.current.chapterTint : n.base);
      m.color.lerp(tmp, 0.03);
    });
  });
  return (
    <>
      {NEBULA.map((n, i) => (
        <sprite key={i} position={n.p} scale={[n.s, n.s, 1]}>
          <spriteMaterial ref={(m) => { mats.current[i] = m; }} map={glowTexture()} color={n.base} transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
        </sprite>
      ))}
    </>
  );
}

/* ---------- the INTERACTUP core ---------- */
function Core({ ui, onSelect }: { ui: UIRef; onSelect: (id: PlanetId | null) => void }) {
  const sc = useRef<THREE.Group>(null);
  const g = useRef<THREE.Group>(null);
  const r1 = useRef<THREE.Mesh>(null);
  const r2 = useRef<THREE.Mesh>(null);
  const tex = planetTexture("core", "#160a6e", "#9aeaff");
  const [atmo] = useState(() => atmoParams("#7a5cff"));
  useFrame((state, dt) => {
    const m = ui.current.reduce ? 0 : 1;
    const t = state.clock.elapsedTime * m;
    if (sc.current) sc.current.scale.setScalar(damp(sc.current.scale.x, ui.current.mode === "intro" && !ui.current.selected ? 1.8 : 1, 2.5, dt));
    if (g.current) { g.current.rotation.y += dt * 0.08 * m; g.current.scale.setScalar(1.5 * (1 + Math.sin(t * 1.2) * 0.015)); }
    if (r1.current) r1.current.rotation.z += dt * 0.25 * m;
    if (r2.current) r2.current.rotation.z -= dt * 0.15 * m;
  });
  return (
    <group ref={sc}>
      <group ref={g} scale={1.5}>
        <mesh onClick={(e) => { e.stopPropagation(); onSelect(null); }} onPointerOver={() => { document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }}>
          <sphereGeometry args={[1, 64, 64]} />
          <meshBasicMaterial map={tex} color="#b7a6ff" toneMapped={false} />
        </mesh>
        <mesh scale={1.38}><sphereGeometry args={[1, 48, 48]} /><shaderMaterial args={[atmo]} /></mesh>
      </group>
      <group rotation={[1.25, 0.2, 0]}>
        <mesh ref={r1}><torusGeometry args={[2.35, 0.025, 12, 160]} /><meshBasicMaterial color="#8fe9ff" transparent opacity={0.85} toneMapped={false} /></mesh>
        <mesh ref={r2} scale={1.12}><torusGeometry args={[2.35, 0.012, 12, 160]} /><meshBasicMaterial color="#b49cff" transparent opacity={0.6} toneMapped={false} /></mesh>
      </group>
      <sprite scale={[11, 11, 1]}><spriteMaterial map={glowTexture()} color="#7a5cff" transparent opacity={0.55} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
      <pointLight intensity={110} distance={70} decay={2} color="#d8ccff" />
    </group>
  );
}

/* ---------- planet personalities ---------- */
interface FxProps { def: PlanetDef; ui: UIRef; act: MutableRefObject<Act> }
const time = (ui: UIRef, clock: THREE.Clock) => (ui.current.reduce ? 0 : clock.elapsedTime);

/** VOICE: a living waveform ring, and sound waves that pulse outward when the planet is selected. */
function VoiceFx({ def, ui, act }: FxProps) {
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const wave = useRef<THREE.LineLoop>(null);
  const arr = useMemo(() => new Float32Array(160 * 3), []);
  useFrame((state) => {
    const t = time(ui, state.clock), a = act.current;
    const inten = 0.1 + a.hover * 0.4 + a.sel * 0.95;
    rings.current.forEach((m, i) => {
      if (!m) return;
      const ph = (t * 0.55 + i / 4) % 1;
      m.scale.setScalar(def.radius * (1.2 + ph * 2.8));
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - ph) * (1 - ph) * inten;
    });
    const w = wave.current;
    if (w) {
      const pos = w.geometry.attributes.position as THREE.BufferAttribute;
      const amp = 0.035 + a.hover * 0.04 + a.sel * 0.08;
      for (let k = 0; k < 160; k++) {
        const ang = (k / 160) * Math.PI * 2, r = def.radius * 1.5 + Math.sin(ang * 9 + t * 3.2) * amp + Math.sin(ang * 4 - t * 2) * amp * 0.5;
        pos.setXYZ(k, Math.cos(ang) * r, 0, Math.sin(ang) * r);
      }
      pos.needsUpdate = true;
    }
  });
  return (
    <group rotation={[0.35, 0, 0.18]}>
      <lineLoop ref={wave}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[arr, 3]} /></bufferGeometry>
        <lineBasicMaterial color={def.color2} transparent opacity={0.85} toneMapped={false} />
      </lineLoop>
      <group rotation={[Math.PI / 2, 0, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} ref={(m) => { rings.current[i] = m; }}>
            <torusGeometry args={[1, 0.012, 8, 128]} />
            <meshBasicMaterial color={def.color2} transparent opacity={0} depthWrite={false} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** CONNECT: glowing nodes drift apart when idle and pull together, lighting their links, when you hover. */
const NODE_N = 18;
function ConnectFx({ def, ui, act }: FxProps) {
  const g = useRef<THREE.Group>(null);
  const nodes = useRef<(THREE.Mesh | null)[]>([]);
  const lines = useRef<THREE.LineSegments>(null);
  const base = useMemo(() => Array.from({ length: NODE_N }, (_, i) => {
    const y = 1 - (i / (NODE_N - 1)) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), th = i * 2.399963;
    return new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).multiplyScalar(def.radius * (1.5 + (i % 3) * 0.2));
  }), [def.radius]);
  const pairs = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; i < NODE_N; i++) for (let j = i + 1; j < NODE_N; j++) if (base[i].distanceTo(base[j]) < def.radius * 1.75) out.push([i, j]);
    return out;
  }, [base, def.radius]);
  const seg = useMemo(() => new Float32Array(pairs.length * 6), [pairs]);
  const cur = useMemo(() => base.map((b) => b.clone()), [base]);
  useFrame((state, dt) => {
    const t = time(ui, state.clock), a = act.current, tight = Math.max(a.hover, a.sel);
    if (g.current && !ui.current.reduce) g.current.rotation.y += dt * 0.18;
    base.forEach((b, i) => {
      const drift = (1 - tight) * (0.3 + 0.12 * Math.sin(t * 0.8 + i)) + tight * 0.0;
      cur[i].copy(b).multiplyScalar(1 + drift);
      const m = nodes.current[i];
      if (m) { m.position.copy(cur[i]); m.scale.setScalar(0.045 * (1 + tight * 0.8 + Math.sin(t * 2 + i) * 0.2 * tight)); }
    });
    pairs.forEach(([i, j], k) => { seg.set([cur[i].x, cur[i].y, cur[i].z, cur[j].x, cur[j].y, cur[j].z], k * 6); });
    const l = lines.current;
    if (l) {
      (l.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (l.material as THREE.LineBasicMaterial).opacity = 0.07 + a.hover * 0.75 + a.sel * 0.55;
    }
  });
  return (
    <group ref={g}>
      <lineSegments ref={lines}>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[seg, 3]} /></bufferGeometry>
        <lineBasicMaterial color={def.color2} transparent opacity={0.1} toneMapped={false} depthWrite={false} />
      </lineSegments>
      {base.map((_, i) => (
        <mesh key={i} ref={(m) => { nodes.current[i] = m; }}>
          <sphereGeometry args={[1, 12, 12]} />
          <meshBasicMaterial color={i % 4 === 0 ? "#ffffff" : def.color2} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** ACHIEVE: five golden rings light up one after another, like achievements unlocking. */
const DIM = new THREE.Color("#5a4416"), GOLD = new THREE.Color("#ffe08a");
function AchieveFx({ def, ui, act }: FxProps) {
  const rings = useRef<(THREE.Mesh | null)[]>([]);
  const gem = useRef<THREE.Mesh>(null);
  useFrame((state, dt) => {
    const t = time(ui, state.clock), a = act.current;
    const p = ui.current.reduce ? 5 : (t * (0.42 + a.hover * 0.5 + a.sel * 0.4)) % 7;
    const fade = p > 6 ? Math.max(0, 7 - p) : 1;
    let last = 0;
    rings.current.forEach((m, i) => {
      if (!m) return;
      const v = Math.max(smooth(i, i + 0.7, p) * fade, a.sel * 0.95, a.hover * 0.35);
      (m.material as THREE.MeshBasicMaterial).color.copy(DIM).lerp(GOLD, v);
      m.rotation.z += dt * (0.1 + v * 0.25) * (i % 2 ? -1 : 1);
      last = v;
    });
    if (gem.current) { gem.current.scale.setScalar(0.02 + 0.075 * last); gem.current.rotation.y += dt * 2; }
  });
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} ref={(m) => { rings.current[i] = m; }} rotation={[Math.PI / 2 + (i - 2) * 0.13, 0, i * 0.4]}>
          <torusGeometry args={[def.radius * (1.4 + i * 0.17), 0.016, 10, 120]} />
          <meshBasicMaterial color="#5a4416" toneMapped={false} />
        </mesh>
      ))}
      <mesh ref={gem} position={[0, def.radius * 2.35, 0]}><octahedronGeometry args={[1, 0]} /><meshBasicMaterial color="#fff2b8" toneMapped={false} /></mesh>
      <Sparkles count={16} scale={def.radius * 3.6} size={3} speed={0.35} color="#ffd36b" opacity={0.8} />
    </group>
  );
}

/** BUILD: a wireframe scaffold and a crowd of geometric structures that emerge as you approach. */
const SHAPES = 11;
function BuildFx({ def, ui, act }: FxProps) {
  const g = useRef<THREE.Group>(null);
  const items = useRef<(THREE.Group | null)[]>([]);
  const scaffold = useRef<THREE.Mesh>(null);
  const dirs = useMemo(() => Array.from({ length: SHAPES }, (_, i) => {
    const y = 1 - (i / (SHAPES - 1)) * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), th = i * 2.399963 + 0.7;
    return new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r);
  }), []);
  useFrame((state, dt) => {
    const t = time(ui, state.clock), a = act.current;
    const e = clamp01(0.12 + a.hover * 0.55 + a.sel * 0.95);
    if (g.current && !ui.current.reduce) g.current.rotation.y += dt * 0.12;
    items.current.forEach((it, i) => {
      if (!it) return;
      const local = clamp01((e * 1.5 - (i / SHAPES) * 0.5) / 0.6);
      const k = local <= 0 ? 0 : easeOutBack(local);
      const sz = (0.1 + (i % 3) * 0.045) * k;
      it.scale.setScalar(Math.max(0.0001, sz));
      it.position.copy(dirs[i]).multiplyScalar(def.radius * (1.45 + 0.55 * local));
      it.rotation.x = t * 0.5 + i;
      it.rotation.y = t * 0.4 + i * 2;
    });
    const s = scaffold.current;
    if (s) { s.rotation.y -= dt * 0.1; (s.material as THREE.MeshBasicMaterial).opacity = 0.18 + e * 0.42; }
  });
  return (
    <group ref={g}>
      <mesh ref={scaffold} scale={def.radius * 1.32}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color={def.color2} wireframe transparent opacity={0.2} toneMapped={false} depthWrite={false} />
      </mesh>
      {dirs.map((_, i) => (
        <group key={i} ref={(m) => { items.current[i] = m; }}>
          <mesh>
            {i % 4 === 0 ? <boxGeometry args={[1, 1, 1]} /> : i % 4 === 1 ? <octahedronGeometry args={[0.8, 0]} /> : i % 4 === 2 ? <icosahedronGeometry args={[0.8, 0]} /> : <tetrahedronGeometry args={[0.9, 0]} />}
            <meshBasicMaterial color={def.color2} toneMapped={false} />
          </mesh>
          <mesh scale={1.5}>
            {i % 4 === 0 ? <boxGeometry args={[1, 1, 1]} /> : i % 4 === 1 ? <octahedronGeometry args={[0.8, 0]} /> : i % 4 === 2 ? <icosahedronGeometry args={[0.8, 0]} /> : <tetrahedronGeometry args={[0.9, 0]} />}
            <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.5} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** EXPLORE: three glowing satellites on tilted orbits; they speed up when you pay attention. */
function ExploreFx({ def, ui, act }: FxProps) {
  const sats = useRef<(THREE.Group | null)[]>([]);
  const ang = useRef([0, 2, 4]);
  const cfg = [{ r: 1.75, tilt: 0.45, v: 1.1 }, { r: 2.1, tilt: -0.6, v: 0.8 }, { r: 2.5, tilt: 1.15, v: 0.55 }];
  useFrame((_, dt) => {
    const a = act.current, boost = 1 + a.hover * 1.4 + a.sel * 1.1;
    cfg.forEach((c, i) => {
      if (!ui.current.reduce) ang.current[i] += dt * c.v * boost;
      const s = sats.current[i];
      if (s) s.rotation.y = ang.current[i];
    });
  });
  return (
    <group>
      {cfg.map((c, i) => (
        <group key={i} rotation={[c.tilt, 0, i * 0.5]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[def.radius * c.r, 0.006, 6, 128]} /><meshBasicMaterial color={def.color2} transparent opacity={0.28} toneMapped={false} /></mesh>
          <group ref={(m) => { sats.current[i] = m; }}>
            <mesh position={[def.radius * c.r, 0, 0]}>
              <octahedronGeometry args={[0.07, 0]} />
              <meshBasicMaterial color="#ffffff" toneMapped={false} />
            </mesh>
            <sprite position={[def.radius * c.r, 0, 0]} scale={[0.5, 0.5, 1]}><spriteMaterial map={glowTexture()} color={def.color2} transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
          </group>
        </group>
      ))}
    </group>
  );
}

/** LEAD: a bright radiant atmosphere with slowly turning rays. */
function LeadFx({ def, ui, act }: FxProps) {
  const rays = useRef<THREE.SpriteMaterial>(null);
  const halo = useRef<THREE.SpriteMaterial>(null);
  const [atmo] = useState(() => atmoParams(def.color2));
  const am = useRef<THREE.ShaderMaterial>(null);
  useFrame((state, dt) => {
    const a = act.current, t = time(ui, state.clock);
    if (rays.current) { if (!ui.current.reduce) rays.current.rotation += dt * 0.06; rays.current.opacity = 0.3 + a.hover * 0.25 + a.sel * 0.3; }
    if (halo.current) halo.current.opacity = 0.5 + a.hover * 0.25 + a.sel * 0.25 + Math.sin(t * 1.4) * 0.05;
    if (am.current) am.current.uniforms.k.value = 1.5 + a.hover * 0.8 + a.sel * 0.8;
  });
  return (
    <group>
      <mesh scale={def.radius * 1.5}><sphereGeometry args={[1, 40, 40]} /><shaderMaterial ref={am} args={[atmo]} /></mesh>
      <sprite scale={[def.radius * 7, def.radius * 7, 1]}><spriteMaterial ref={halo} map={glowTexture()} color={def.color2} transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
      <sprite scale={[def.radius * 9, def.radius * 9, 1]}><spriteMaterial ref={rays} map={rayTexture()} color="#d9c8ff" transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>
    </group>
  );
}

const FX: Record<PlanetId, (p: FxProps) => React.JSX.Element> = { voice: VoiceFx, connect: ConnectFx, achieve: AchieveFx, build: BuildFx, explore: ExploreFx, lead: LeadFx };

/* ---------- one planet ---------- */
interface PlanetProps {
  def: PlanetDef; ui: UIRef; hovered: PlanetId | null; selected: PlanetId | null;
  onHover: (id: PlanetId | null) => void; onSelect: (id: PlanetId | null) => void;
}
function Planet({ def, ui, hovered, selected, onHover, onSelect }: PlanetProps) {
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Mesh>(null);
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  const atmoMat = useRef<THREE.ShaderMaterial>(null);
  const haloMat = useRef<THREE.MeshBasicMaterial>(null);
  const halo = useRef<THREE.Mesh>(null);
  const orbitMat = useRef<THREE.MeshBasicMaterial>(null);
  const act = useRef<Act>({ hover: 0, sel: 0, dim: 0 });
  const st = useRef({ ang: def.phase, spd: 1 });
  const [atmo] = useState(() => atmoParams(def.color2));
  const tex = planetTexture(def.id, def.color, def.color2);
  const Fx = FX[def.id];
  useEffect(() => {
    const g = root.current;
    if (g) planetGroups.set(def.id, g);
    return () => { planetGroups.delete(def.id); };
  }, [def.id]);

  useFrame((state, dt) => {
    const u = ui.current, a = act.current, s = st.current;
    if (root.current && planetGroups.get(def.id) !== root.current) planetGroups.set(def.id, root.current);
    const focus = u.selected ?? (u.mode === "story" ? u.chapterPlanet : null) ?? u.guide;
    const m = u.reduce ? 0 : 1;
    a.hover = damp(a.hover, u.hovered === def.id || u.guide === def.id ? 1 : 0, 6, dt);
    a.sel = damp(a.sel, u.selected === def.id ? 1 : 0, 5, dt);
    a.dim = damp(a.dim, u.selected !== null && u.selected !== def.id ? 1 : 0, 4, dt);
    s.spd = damp(s.spd, focus === def.id ? 0 : focus ? 0.35 : 1, 3, dt);
    s.ang += dt * def.speed * s.spd * m;
    if (root.current) root.current.position.set(Math.cos(s.ang) * def.orbit, Math.sin(s.ang * 2 + def.phase) * 0.28, Math.sin(s.ang) * def.orbit);
    if (body.current) body.current.scale.setScalar(damp(body.current.scale.x, 1 + a.hover * 0.18 + a.sel * 0.28 - a.dim * 0.18, 6, dt));
    if (spin.current) spin.current.rotation.y += dt * 0.12 * m;
    if (mat.current) { mat.current.opacity = 1 - a.dim * 0.5; mat.current.emissiveIntensity = 0.2 + a.hover * 0.3 + a.sel * 0.25; }
    if (atmoMat.current) atmoMat.current.uniforms.k.value = 0.85 + a.hover * 1.0 + a.sel * 0.8 - a.dim * 0.55;
    if (haloMat.current) haloMat.current.opacity = Math.max(a.hover, a.sel) * 0.85;
    if (halo.current) { halo.current.rotation.z += dt * 0.5 * m; halo.current.scale.setScalar(def.radius * (1.75 + Math.sin(state.clock.elapsedTime * 2) * 0.03 * m)); }
    if (orbitMat.current) orbitMat.current.opacity = 0.08 + a.hover * 0.4 + a.sel * 0.25;
  });

  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[def.orbit - 0.012, def.orbit + 0.012, 200]} />
        <meshBasicMaterial ref={orbitMat} color={def.color2} transparent opacity={0.08} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={root}>
        <group ref={body}>
          <mesh ref={spin}>
            <sphereGeometry args={[def.radius, 48, 48]} />
            <meshStandardMaterial ref={mat} map={tex} emissive={def.color2} emissiveMap={tex} emissiveIntensity={0.2} roughness={0.85} metalness={0.05} transparent />
          </mesh>
          <mesh scale={def.radius * 1.32}><sphereGeometry args={[1, 40, 40]} /><shaderMaterial ref={atmoMat} args={[atmo]} /></mesh>
          <mesh ref={halo} rotation={[1.1, 0, 0]}>
            <ringGeometry args={[0.97, 1.0, 96]} />
            <meshBasicMaterial ref={haloMat} color={def.color2} transparent opacity={0} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
          </mesh>
          <Fx def={def} ui={ui} act={act} />
          <mesh
            onPointerOver={(e) => { e.stopPropagation(); onHover(def.id); document.body.style.cursor = "pointer"; }}
            onPointerOut={() => { onHover(null); document.body.style.cursor = ""; }}
            onClick={(e) => { e.stopPropagation(); if (e.delta > 6) return; onSelect(def.id); }}
          >
            <sphereGeometry args={[def.radius * 1.9, 16, 16]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
          {hovered === def.id && selected !== def.id && (
            <Html position={[0, def.radius * 1.9, 0]} center zIndexRange={[30, 0]} style={{ pointerEvents: "none" }}>
              <div className="galaxy-label">
                <b>{def.name}</b>
                <span>{def.tag}</span>
              </div>
            </Html>
          )}
        </group>
      </group>
    </>
  );
}

/* ---------- camera ---------- */
// Scratch vectors and the planet registry live at module scope: they are mutated every frame and are not React state.
const T = { p: new THREE.Vector3(), l: new THREE.Vector3(), out: new THREE.Vector3(), tan: new THREE.Vector3(), fwd: new THREE.Vector3(), right: new THREE.Vector3(), inside: new THREE.Vector3(0, 0, 0.8), far: new THREE.Vector3(0, 0, -30) };
const planetGroups = new Map<string, THREE.Group>();
function Rig({ ui, warp, children }: { ui: UIRef; warp: MutableRefObject<{ v: number }>; children: React.ReactNode }) {
  const uni = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const cam = useRef({ pos: new THREE.Vector3(0, 3.4, 17), look: new THREE.Vector3() });
  const tmp = T;
  // Drag to spin the whole universe 360° (with momentum), so no one waits for a planet to orbit round.
  const spin = useRef({ yaw: 0, vel: 0, down: false, x: 0, lastT: 0 });
  const el = useThree((s) => s.gl.domElement);
  useEffect(() => {
    const sp = spin.current;
    const canDrag = () => (ui.current.mode === "galaxy" || ui.current.mode === "intro") && !ui.current.selected;
    const down = (e: PointerEvent) => { if (!canDrag()) return; sp.down = true; sp.x = e.clientX; sp.lastT = e.timeStamp; sp.vel = 0; };
    const move = (e: PointerEvent) => {
      if (!sp.down) return;
      const dx = e.clientX - sp.x, dtm = Math.max(1, e.timeStamp - sp.lastT);
      sp.x = e.clientX; sp.lastT = e.timeStamp;
      const dy = dx * 0.0062;
      sp.yaw += dy;
      sp.vel = dy / (dtm / 1000);
      if (Math.abs(dx) > 1) document.body.style.cursor = "grabbing";
    };
    const up = () => { sp.down = false; document.body.style.cursor = ""; };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [el, ui]);
  useFrame((state, dt) => {
    const u = ui.current, c = cam.current, aspect = state.size.width / state.size.height;
    const sp = spin.current;
    if (!sp.down) { sp.yaw += sp.vel * dt; sp.vel = damp(sp.vel, 0, 2.6, dt); }
    if (uni.current) uni.current.rotation.y = sp.yaw;
    const portrait = aspect < 0.95;
    const S = Math.min(1, Math.max(0.5, aspect * 0.9));
    uni.current?.scale.setScalar(S);
    const chapterFocus = u.mode === "story" ? u.chapterPlanet : null;
    const focus = u.selected ?? chapterFocus ?? u.guide;
    const wantPos = tmp.p, wantLook = tmp.l;
    const group = focus ? planetGroups.get(focus) ?? null : null;
    if (u.mode === "intro" && !u.selected) {
      wantPos.set(0, 3.4, 17);
      wantLook.set(portrait ? 0 : -5.6, portrait ? 3.6 : 0, 0);
    } else if (group) {
      group.getWorldPosition(wantLook);
      tmp.out.set(wantLook.x, 0, wantLook.z).normalize();
      tmp.tan.set(-tmp.out.z, 0, tmp.out.x);
      const k = Math.max(S, 0.72) * (portrait ? 1.35 : 1); // phones: stand further back so the planet fits above the info sheet
      wantPos.copy(wantLook).addScaledVector(tmp.out, 2.6 * k).addScaledVector(tmp.tan, 5.6 * k);
      wantPos.y += 1.7 * k;
      tmp.fwd.copy(wantLook).sub(wantPos).normalize();
      tmp.right.crossVectors(tmp.fwd, state.camera.up).normalize();
      const side = u.selected || u.mode !== "story" ? 1 : u.chapterSide; // keep the planet clear of the chapter text // selected: info panel on the right, planet on the left
      if (portrait) { wantPos.y -= 1.25; wantLook.y -= 1.25; } else { wantPos.addScaledVector(tmp.right, 2.7 * k * side); wantLook.addScaledVector(tmp.right, 2.7 * k * side); }
    } else if (u.mode === "story") {
      wantPos.set(-5, 7, 22);
      wantLook.set(0, 0, 0);
      if (!portrait) { wantPos.x += 2.2 * u.chapterSide; wantLook.x += 2.2 * u.chapterSide; } else { wantPos.y -= 1; wantLook.y -= 1; }
    } else {
      wantPos.set(0, 8.6, 19.5);
      wantLook.set(0, 0, 0);
      if (portrait) { wantLook.y -= 0.6; wantPos.y -= 0.6; }
    }
    const f = u.reduce ? 1 : 1 - Math.exp(-dt * 2.3);
    c.pos.lerp(wantPos, f);
    c.look.lerp(wantLook, f);
    const w = warp.current.v;
    tmp.out.copy(c.pos).lerp(tmp.inside, w);
    tmp.fwd.copy(c.look).lerp(tmp.far, w);
    state.camera.position.copy(tmp.out);
    state.camera.lookAt(tmp.fwd);
    const fov = 45 + w * 38;
    const cm = state.camera as THREE.PerspectiveCamera;
    if (Math.abs(cm.fov - fov) > 0.05) { cm.fov = fov; cm.updateProjectionMatrix(); }
    if (light.current) { light.current.position.copy(state.camera.position); light.current.intensity = damp(light.current.intensity, focus ? 16 : 0, 3, dt); }
  });
  return (
    <>
      <pointLight ref={light} intensity={0} distance={14} decay={2} color="#ffffff" />
      <group ref={uni}>{children}</group>
    </>
  );
}

/* ---------- scene root ---------- */
export default function GalaxyScene(props: SceneProps) {
  const { mode, selected, hovered, chapterPlanet, chapterSide, chapterTint, reduce, warp, active, onHover, onSelect, light, guide } = props;
  const ui = useRef<SceneUI>({ mode, selected, hovered, chapterPlanet, chapterSide, chapterTint, reduce, guide });
  useEffect(() => { ui.current = { mode, selected, hovered, chapterPlanet, chapterSide, chapterTint, reduce, guide }; });
  const small = typeof window !== "undefined" && window.innerWidth < 760;
  return (
    <Canvas dpr={[1, small ? 1.4 : 1.75]} camera={{ position: [0, 3.4, 17], fov: 45, near: 0.1, far: 400 }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} frameloop={active ? "always" : "demand"} style={{ touchAction: "pan-y" }} aria-hidden>
      {!light && <color attach="background" args={["#03040c"]} />}
      <ambientLight intensity={0.85} color="#9fb0ff" />
      <directionalLight position={[4, 10, 22]} intensity={1.5} color="#dfe6ff" />
      <StarField ui={ui} count={small ? 1400 : 2600} />
      <Nebula ui={ui} />
      <Sparkles count={small ? 60 : 130} scale={[26, 9, 26]} size={2.2} speed={0.25} color="#a9b8ff" opacity={0.55} />
      <Rig ui={ui} warp={warp}>
        <Core ui={ui} onSelect={onSelect} />
        {PLANETS.map((d) => <Planet key={d.id} def={d} ui={ui} hovered={hovered} selected={selected} onHover={onHover} onSelect={onSelect} />)}
      </Rig>
    </Canvas>
  );
}
