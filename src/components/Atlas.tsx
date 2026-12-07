"use client";
// Living Atlas: the real outline of India, every state extruded as glass, with chapter pins, glowing arcs from the hub,
// hover and click on states, a radar sweep and a fly-to camera.
// Callers: src/app/page.tsx (hero) and src/app/atlas/page.tsx (explorable). Data: src/lib/indiaMap.ts.
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Html, Lightformer } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { CITY } from "@/lib/geo";
import { STATES, project, stateAt } from "@/lib/indiaMap";

const HUB = "New Delhi";
const DEPTH = 0.07;

export interface AtlasCity { city: string; active: boolean }
interface Pin extends AtlasCity { at: THREE.Vector3; state: string | null }

function ringPoints(r: [number, number][]) {
  return r.map(([lon, lat]) => { const [x, y] = project(lon, lat); return new THREE.Vector2(x, y); });
}

interface Built { name: string; geom: THREE.ExtrudeGeometry; lines: THREE.BufferGeometry[]; mid: THREE.Vector3 }

function useStates(): Built[] {
  return useMemo(() => STATES.map((s) => {
    const shapes = s.p.map((poly) => {
      const sh = new THREE.Shape(ringPoints(poly[0]));
      poly.slice(1).forEach((h) => sh.holes.push(new THREE.Path(ringPoints(h))));
      return sh;
    });
    const geom = new THREE.ExtrudeGeometry(shapes, { depth: DEPTH, bevelEnabled: false });
    geom.computeBoundingBox();
    const mid = new THREE.Vector3();
    geom.boundingBox!.getCenter(mid);
    const lines = s.p.flatMap((poly) => poly.map((r) => new THREE.BufferGeometry().setFromPoints(ringPoints(r).map((v) => new THREE.Vector3(v.x, v.y, DEPTH + 0.002)))));
    return { name: s.n, geom, lines, mid };
  }), []);
}

function StateMesh({ b, tone, vivid, interactive, hoverable, hasPin, onPick, onHover }: { b: Built; tone: "idle" | "pinned" | "selected"; vivid: boolean; interactive: boolean; hoverable: boolean; hasPin: boolean; onPick: () => void; onHover: (name: string | null) => void }) {
  const g = useRef<THREE.Group>(null);
  const mat = useRef<THREE.MeshPhysicalMaterial>(null);
  const hot = useRef(false);
  useFrame((_, dt) => {
    if (!g.current || !mat.current) return;
    const lift = hot.current ? 0.14 : tone === "selected" ? 0.1 : 0;
    g.current.position.z = THREE.MathUtils.damp(g.current.position.z, lift, 9, dt);
    const e = hot.current ? 1.1 : tone === "selected" ? 0.8 : tone === "pinned" ? 0.28 : 0.1;
    mat.current.emissiveIntensity = THREE.MathUtils.damp(mat.current.emissiveIntensity, e, 9, dt);
  });
  const color = tone === "selected" ? (vivid ? "#3b4dff" : "#4a63ff") : tone === "pinned" ? (vivid ? "#1f2fc4" : "#1b2a86") : vivid ? "#1a2399" : "#0c1130";
  return (
    <group ref={g}>
      <mesh
        geometry={b.geom}
        onPointerOver={hoverable ? (e) => { e.stopPropagation(); hot.current = true; onHover(b.name); document.body.style.cursor = interactive && hasPin ? "pointer" : ""; } : undefined}
        onPointerOut={hoverable ? () => { hot.current = false; onHover(null); document.body.style.cursor = ""; } : undefined}
        onClick={interactive ? (e) => { e.stopPropagation(); onPick(); } : undefined}
      >
        <meshPhysicalMaterial ref={mat} color={color} emissive={vivid ? color : "#5d78ff"} emissiveIntensity={vivid ? 0.28 : 0.1} metalness={vivid ? 0.25 : 0.2} roughness={vivid ? 0.38 : 0.4} clearcoat={vivid ? 0.25 : 0.3} clearcoatRoughness={vivid ? 0.35 : 0.3} envMapIntensity={vivid ? 0.22 : 0.25} />
      </mesh>
      {b.lines.map((l, i) => (
        <lineLoop key={i} geometry={l}><lineBasicMaterial color={tone === "idle" ? "#6f9bff" : "#bcd8ff"} transparent opacity={tone === "idle" ? 0.55 : 0.95} /></lineLoop>
      ))}
    </group>
  );
}

function PinMark({ pin, selected, interactive, onSelect }: { pin: Pin; selected: boolean; interactive: boolean; onSelect?: (c: string) => void }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const t = (clock.elapsedTime * 0.7 + pin.at.x * 3) % 1;
    ring.current.scale.setScalar(1 + t * (selected ? 4.5 : 2.8));
    (ring.current.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.75;
  });
  const color = pin.active ? "#9ec5ff" : "#ffb347";
  const h = selected ? 0.42 : 0.26;
  return (
    <group position={[pin.at.x, pin.at.y, DEPTH + 0.01]}>
      <mesh ref={ring}><ringGeometry args={[0.04, 0.05, 40]} /><meshBasicMaterial color={color} transparent side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <mesh position={[0, 0, h / 2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.005, 0.012, h, 8]} /><meshBasicMaterial color={color} transparent opacity={0.7} /></mesh>
      <mesh position={[0, 0, h]}><sphereGeometry args={[selected ? 0.05 : 0.036, 16, 16]} /><meshBasicMaterial color={selected ? "#ffffff" : color} /></mesh>
      {interactive && (
        <mesh position={[0, 0, h * 0.6]} onClick={(e) => { e.stopPropagation(); onSelect?.(pin.city); }} onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }}>
          <sphereGeometry args={[0.14, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
      {(selected) && <Html center position={[0, 0, h + 0.16]} style={{ pointerEvents: "none" }}><span className="whitespace-nowrap rounded-full border border-white/25 bg-black/70 px-3 py-1 text-xs font-semibold text-white backdrop-blur">{pin.city}</span></Html>}
    </group>
  );
}

function Arc({ from, to, seed }: { from: THREE.Vector3; to: THREE.Vector3; seed: number }) {
  const pulse = useRef<THREE.Mesh>(null);
  const { curve, line } = useMemo(() => {
    const a = new THREE.Vector3(from.x, from.y, DEPTH + 0.02);
    const b = new THREE.Vector3(to.x, to.y, DEPTH + 0.02);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.z += 0.18 + a.distanceTo(b) * 0.28;
    const c = new THREE.QuadraticBezierCurve3(a, mid, b);
    const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(c.getPoints(56)), new THREE.LineBasicMaterial({ color: "#7be0ff", transparent: true, opacity: 0.45, depthWrite: false }));
    return { curve: c, line: l };
  }, [from, to]);
  useFrame(({ clock }) => {
    if (!pulse.current) return;
    const t = (clock.elapsedTime * 0.25 + seed) % 1;
    pulse.current.position.copy(curve.getPoint(t));
    pulse.current.scale.setScalar(Math.sin(t * Math.PI) + 0.25);
  });
  return (
    <>
      <primitive object={line} />
      <mesh ref={pulse}><sphereGeometry args={[0.022, 10, 10]} /><meshBasicMaterial color="#ffffff" /></mesh>
    </>
  );
}

function Radar() {
  const sweep = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (sweep.current) sweep.current.rotation.z -= dt * 0.5; });
  return (
    <group position={[0, 0.05, -0.03]}>
      {[2.45, 2.75].map((r, i) => <mesh key={r}><ringGeometry args={[r, r + 0.012, 128]} /><meshBasicMaterial color="#6f9bff" transparent opacity={i ? 0.18 : 0.32} /></mesh>)}
      <mesh ref={sweep}><circleGeometry args={[2.75, 64, 0, 0.7]} /><meshBasicMaterial color="#5d78ff" transparent opacity={0.13} depthWrite={false} /></mesh>
    </group>
  );
}

function Scene({ cities, selected, interactive, hoverOnly, spin, onSelect }: { cities: AtlasCity[]; selected: string | null; interactive: boolean; hoverOnly: boolean; spin: boolean; onSelect?: (c: string) => void }) {
  const built = useStates();
  const root = useRef<THREE.Group>(null);
  const [hover, setHover] = useState<string | null>(null);
  const pins: Pin[] = useMemo(() => cities.filter((c) => CITY[c.city]).map((c) => {
    const [lat, lon] = CITY[c.city];
    const [x, y] = project(lon, lat);
    return { ...c, at: new THREE.Vector3(x, y, 0), state: stateAt(lat, lon) };
  }), [cities]);
  const hub = pins.find((p) => p.city === HUB);
  const tilt = -0.6;
  const { gl } = useThree();
  // Trackball state: accumulated drag rotation (a quaternion) plus the angular velocity kept after release.
  const trackball = useRef({ q: new THREE.Quaternion(), base: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.6, 0, 0)), qa: new THREE.Quaternion(), vx: 0, vy: 0, grab: null as { x: number; y: number } | null });
  const tumble = (dx: number, dy: number) => {
    const t = trackball.current;
    t.q.premultiply(t.qa.setFromAxisAngle(new THREE.Vector3(1, 0, 0), dy)).premultiply(t.qa.setFromAxisAngle(new THREE.Vector3(0, 1, 0), dx)).normalize();
  };

  // Drag to turn the map a full 360 degrees (no zoom, no pan). Releasing keeps a little momentum.
  useEffect(() => {
    if (!spin) return;
    const el = gl.domElement;
    const down = (e: PointerEvent) => { trackball.current.grab = { x: e.clientX, y: e.clientY }; trackball.current.vx = trackball.current.vy = 0; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      const g = trackball.current.grab;
      if (!g) return;
      const dx = (e.clientX - g.x) * 0.011;
      const dy = (e.clientY - g.y) * 0.011;
      trackball.current.grab = { x: e.clientX, y: e.clientY };
      trackball.current.vx = dx;
      trackball.current.vy = dy;
      tumble(dx, dy);
    };
    const up = () => { trackball.current.grab = null; };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [gl, spin]);
  const sel = pins.find((p) => p.city === selected);

  useFrame(({ pointer, clock }, dt) => {
    const r = root.current;
    if (!r) return;
    const focus = interactive && sel;
    r.rotation.x = THREE.MathUtils.damp(r.rotation.x, tilt + pointer.y * 0.08, 3, dt);
    if (spin) {
      if (!trackball.current.grab) { tumble(trackball.current.vx * dt * 60, trackball.current.vy * dt * 60); const k = Math.pow(0.93, dt * 60); trackball.current.vx *= k; trackball.current.vy *= k; }
      r.quaternion.copy(trackball.current.q).multiply(trackball.current.base);
    } else {
      r.rotation.z = THREE.MathUtils.damp(r.rotation.z, pointer.x * 0.12 + Math.sin(clock.elapsedTime * 0.25) * 0.04, 3, dt);
    }
    const s = focus ? 1.25 : 1;
    r.scale.setScalar(THREE.MathUtils.damp(r.scale.x, s, 3.5, dt));
    r.position.x = THREE.MathUtils.damp(r.position.x, focus ? -sel.at.x * s : 0, 3.5, dt);
    r.position.y = THREE.MathUtils.damp(r.position.y, -0.1 + (focus ? -sel.at.y * s * 0.8 : 0), 3.5, dt);
  });

  const toneOf = (name: string): "idle" | "pinned" | "selected" => (sel?.state === name ? "selected" : pins.some((p) => p.state === name) ? "pinned" : "idle");
  const pickState = (name: string) => { const p = pins.find((x) => x.state === name); if (p) onSelect?.(p.city); };

  return (
    <>
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={4} position={[0, 5, 2]} scale={[10, 3, 1]} color="#ffffff" />
        <Lightformer form="rect" intensity={2.5} position={[-5, 1, 3]} scale={[2, 6, 1]} color="#7a8cff" />
        <Lightformer form="rect" intensity={2.5} position={[5, 1, 3]} scale={[2, 6, 1]} color="#7be0ff" />
      </Environment>
      <ambientLight intensity={spin ? 0.5 : 0.3} />
      <directionalLight position={[2, 4, 5]} intensity={spin ? 1.6 : 0.6} color="#dfe8ff" />
      <group ref={root} rotation={[tilt, 0, 0]} position={[0, -0.1, 0]}>
        <Radar />
        {built.map((b) => <StateMesh key={b.name} b={b} tone={toneOf(b.name)} vivid={spin} interactive={interactive} hoverable={interactive || hoverOnly} hasPin={pins.some((p) => p.state === b.name)} onPick={() => pickState(b.name)} onHover={setHover} />)}
        {hub && pins.filter((p) => p.city !== HUB).map((p, i) => <Arc key={p.city} from={hub.at} to={p.at} seed={i * 0.137} />)}
        {pins.map((p) => <PinMark key={p.city} pin={p} selected={p.city === selected} interactive={interactive} onSelect={onSelect} />)}
        {(interactive || hoverOnly) && hover && (() => { const b = built.find((x) => x.name === hover); return b ? <Html center position={[b.mid.x, b.mid.y, DEPTH + 0.3]} style={{ pointerEvents: "none" }}><span className="whitespace-nowrap rounded-full border border-white/20 bg-black/60 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur">{hover}</span></Html> : null; })()}
      </group>
    </>
  );
}

export default function Atlas({ cities, selected = null, interactive = false, hoverOnly = false, spin = false, onSelect }: { cities: AtlasCity[]; selected?: string | null; interactive?: boolean; hoverOnly?: boolean; spin?: boolean; onSelect?: (city: string) => void; zoom?: number }) {
  return (
    <Canvas camera={{ position: [0, 0, spin ? 6.5 : 7.4], fov: 40 }} dpr={[1, 1.6]} gl={{ antialias: true, alpha: true }} aria-hidden>
      <Scene cities={cities} selected={selected} interactive={interactive} hoverOnly={hoverOnly} spin={spin} onSelect={onSelect} />
    </Canvas>
  );
}
