"use client";
// The WebGL scene behind Hero3D (split out so three.js loads only on the client, after first paint).
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, MeshDistortMaterial, MeshTransmissionMaterial, RoundedBox } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { HeroVariant } from "./Hero3D";
import { TILE_ICONS } from "@/lib/tileIcons";

interface Props { variant: HeroVariant; tint: string; tint2: string; active: boolean; reduce: boolean }

/** Window-level pointer in -1..1 (the canvas ignores pointer events so the page stays clickable). */
function usePointer() {
  const p = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const on = (e: PointerEvent) => { p.current.x = (e.clientX / window.innerWidth) * 2 - 1; p.current.y = -((e.clientY / window.innerHeight) * 2 - 1); };
    window.addEventListener("pointermove", on, { passive: true });
    return () => window.removeEventListener("pointermove", on);
  }, []);
  return p;
}

function Rig({ children, reduce }: { children: React.ReactNode; reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const pointer = usePointer();
  useFrame((state, dt) => {
    const o = g.current;
    if (!o || reduce) return;
    o.rotation.y = THREE.MathUtils.damp(o.rotation.y, pointer.current.x * 0.55, 3.5, dt);
    o.rotation.x = THREE.MathUtils.damp(o.rotation.x, -pointer.current.y * 0.35, 3.5, dt);
    o.position.y = Math.sin(state.clock.elapsedTime * 0.8) * 0.08;
  });
  return <group ref={g}>{children}</group>;
}

function Spin({ children, speed = 0.25, reduce }: { children: React.ReactNode; speed?: number; reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => { if (g.current && !reduce) g.current.rotation.y += dt * speed; });
  return <group ref={g}>{children}</group>;
}

function Orb({ tint2 }: { tint2: string }) {
  return (
    <mesh>
      <icosahedronGeometry args={[1.3, 24]} />
      <MeshDistortMaterial color={tint2} distort={0.38} speed={1.8} metalness={0.95} roughness={0.14} envMapIntensity={1.7} iridescence={1} iridescenceIOR={1.4} />
    </mesh>
  );
}

function Knot({ tint2, reduce }: { tint2: string; reduce: boolean }) {
  const m = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (m.current && !reduce) { m.current.rotation.x += dt * 0.25; m.current.rotation.y += dt * 0.35; } });
  return (
    <mesh ref={m}>
      <torusKnotGeometry args={[0.9, 0.3, 240, 36]} />
      <meshStandardMaterial color={tint2} metalness={1} roughness={0.14} envMapIntensity={1.6} />
    </mesh>
  );
}

function Crystal({ tint, reduce }: { tint: string; reduce: boolean }) {
  const m = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => { if (m.current && !reduce) { m.current.rotation.y += dt * 0.3; m.current.rotation.z += dt * 0.12; } });
  return (
    <group>
      <mesh ref={m}>
        <icosahedronGeometry args={[1.35, 0]} />
        <MeshTransmissionMaterial color={tint} samples={4} resolution={384} thickness={0.8} roughness={0.04} chromaticAberration={0.35} anisotropicBlur={0.2} distortion={0.3} distortionScale={0.4} temporalDistortion={0.1} ior={1.35} backside={false} />
      </mesh>
      <mesh>
        <octahedronGeometry args={[0.38, 0]} />
        <meshStandardMaterial color="#ffffff" metalness={1} roughness={0.1} />
      </mesh>
    </group>
  );
}

// Glowing glass pebble: a tilted, teardrop-shaped lump of glass with a hot core (after the "liquid glass" motion reference).
function Pebble({ tint, tint2, reduce }: { tint: string; tint2: string; reduce: boolean }) {
  const g = useRef<THREE.Group>(null);
  const core = useRef<THREE.Mesh>(null);
  useFrame((state, dt) => {
    if (g.current && !reduce) { g.current.rotation.y += dt * 0.45; g.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.5) * 0.12; }
    if (core.current && !reduce) core.current.scale.setScalar(1 + Math.sin(state.clock.elapsedTime * 1.6) * 0.04);
  });
  return (
    <group rotation={[0.1, 0, -0.45]}>
      <group ref={g}>
        <mesh scale={[0.82, 1.32, 0.72]}>
          <sphereGeometry args={[1, 96, 96]} />
          <MeshTransmissionMaterial color={tint2} attenuationColor={tint} attenuationDistance={1.1} samples={8} resolution={512} thickness={1.4} roughness={0.02} chromaticAberration={0.25} anisotropicBlur={0.1} distortion={0.35} distortionScale={0.3} temporalDistortion={0.05} ior={1.3} envMapIntensity={2.4} backside backsideThickness={0.8} />
        </mesh>
        <mesh ref={core} position={[0.12, -0.25, 0.1]} scale={[0.5, 0.85, 0.42]}>
          <sphereGeometry args={[1, 48, 48]} />
          <meshBasicMaterial color={tint} transparent opacity={0.55} toneMapped={false} />
        </mesh>
        <mesh position={[-0.28, 0.5, 0.52]} rotation={[0, 0.2, 0.35]} scale={[0.26, 0.5, 0.05]}>
          <sphereGeometry args={[1, 32, 32]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.55} toneMapped={false} />
        </mesh>
      </group>
      <pointLight position={[0.5, -0.4, 1.4]} intensity={6} color={tint} distance={5} />
    </group>
  );
}

// Fixed node layout so server and client agree and the shape is stable between renders.
const NODES: [number, number, number][] = [[0, 0, 0], [1.3, 0.5, 0.2], [-1.2, 0.7, -0.3], [0.5, -1.2, 0.5], [-0.8, -0.9, 0.7], [1.0, 1.2, -0.6], [-1.5, -0.2, 0.4], [0.2, 1.5, 0.3], [1.5, -0.7, -0.4], [-0.3, 0.1, 1.3]];

function Cluster({ tint, tint2, reduce }: { tint: string; tint2: string; reduce: boolean }) {
  const lines = useMemo(() => {
    const pts: number[] = [];
    NODES.forEach((a, i) => NODES.forEach((b, j) => { if (j > i && new THREE.Vector3(...a).distanceTo(new THREE.Vector3(...b)) < 1.9) pts.push(...a, ...b); }));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  return (
    <Spin speed={0.2} reduce={reduce}>
      <lineSegments geometry={lines}><lineBasicMaterial color={tint2} transparent opacity={0.55} /></lineSegments>
      {NODES.map((p, i) => (
        <mesh key={i} position={p} scale={i === 0 ? 1.5 : 0.7 + (i % 3) * 0.18}>
          <sphereGeometry args={[0.2, 32, 32]} />
          {i % 2 === 0 ? <meshStandardMaterial color={tint} metalness={1} roughness={0.12} envMapIntensity={1.6} /> : <meshPhysicalMaterial color={tint2} metalness={0.1} roughness={0.05} transmission={0.9} thickness={0.5} ior={1.4} />}
        </mesh>
      ))}
    </Spin>
  );
}

// Tile glyphs: InteractUp's own symbols (speaking, streak, circles, events, atlas, achievements, AI coach, certificates, launch),
// rendered once from lucide SVGs onto a canvas texture.
const glyphCache: THREE.CanvasTexture[] = [];
function glyph(i: number): THREE.CanvasTexture {
  if (glyphCache[i]) return glyphCache[i];
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="128" height="128" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${TILE_ICONS[i % TILE_ICONS.length]}</svg>`;
  const img = new Image();
  img.onload = () => { c.getContext("2d")?.drawImage(img, 8, 8, 112, 112); t.needsUpdate = true; };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  glyphCache[i] = t;
  return t;
}

export function Ring({ tint, tint2, reduce }: { tint: string; tint2: string; reduce: boolean }) {
  const count = 9;
  return (
    <group rotation={[0.8, 0, 0.15]} scale={0.8}>
      <Spin speed={0.28} reduce={reduce}>
        {Array.from({ length: count }, (_, i) => {
          const a = (i / count) * Math.PI * 2;
          return (
            <group key={i} position={[Math.sin(a) * 1.75, Math.sin(a * 2) * 0.12, Math.cos(a) * 1.75]} rotation={[0, a, 0]}>
              <RoundedBox args={[0.78, 0.78, 0.2]} radius={0.17} smoothness={4}>
                <meshPhysicalMaterial color="#141a45" metalness={0.35} roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} envMapIntensity={2} emissive={tint} emissiveIntensity={0.18} />
              </RoundedBox>
              <mesh position={[0, 0, 0.106]}>
                <planeGeometry args={[0.46, 0.46]} />
                <meshBasicMaterial map={glyph(i)} transparent color={i % 3 === 0 ? tint2 : "#ffffff"} toneMapped={false} />
              </mesh>
              <RoundedBox args={[0.84, 0.84, 0.16]} radius={0.2} smoothness={3} position={[0, 0, -0.03]}>
                <meshBasicMaterial color={tint} transparent opacity={0.28} />
              </RoundedBox>
            </group>
          );
        })}
      </Spin>
    </group>
  );
}

export function Env({ tint, tint2 }: { tint: string; tint2: string }) {
  return (
    <Environment resolution={256}>
      <Lightformer form="rect" intensity={5} position={[0, 5, -4]} scale={[12, 4, 1]} color="#ffffff" />
      <Lightformer form="rect" intensity={3} position={[-6, 0, 2]} scale={[2, 8, 1]} rotation-y={Math.PI / 2} color={tint} />
      <Lightformer form="rect" intensity={3} position={[6, 1, 2]} scale={[2, 8, 1]} rotation-y={-Math.PI / 2} color={tint2} />
      <Lightformer form="circle" intensity={2} position={[0, -4, 3]} scale={5} color="#ffffff" />
      <Lightformer form="rect" intensity={1.1} position={[0, 0.5, 7]} scale={[14, 10, 1]} color="#dfe6ff" />
      <Lightformer form="ring" intensity={4} position={[0, 0, -6]} scale={6} color={tint2} />
    </Environment>
  );
}

export default function Hero3DScene({ variant, tint, tint2, active, reduce }: Props) {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 5.4], fov: 40 }} gl={{ alpha: true, antialias: true }} frameloop={active && !reduce ? "always" : "demand"} aria-hidden>
      <Env tint={tint} tint2={tint2} />
      <Rig reduce={reduce}>
        {variant === "orb" && <Orb tint2={tint2} />}
        {variant === "knot" && <Knot tint2={tint2} reduce={reduce} />}
        {variant === "crystal" && <Crystal tint={tint} reduce={reduce} />}
        {variant === "cluster" && <Cluster tint={tint} tint2={tint2} reduce={reduce} />}
        {variant === "bubble" && <Pebble tint={tint} tint2={tint2} reduce={reduce} />}
        {variant === "ring" && <Ring tint={tint} tint2={tint2} reduce={reduce} />}
      </Rig>
    </Canvas>
  );
}
