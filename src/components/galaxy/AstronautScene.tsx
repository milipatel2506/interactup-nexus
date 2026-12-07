"use client";
// The Cosmic Guide's 3D astronaut: a transparent React Three Fiber canvas holding a realistic, adult-proportioned spacesuit figure
// (jointed limbs, gloves, ribbed cuffs, boots, instrument chest box, life-support pack, ear caps, starry mirrored visor, purple/cyan lights)
// floating in zero gravity. Visual direction: a cinematic blue-violet lit explorer. Built in code, so no model file is needed.
// Caller: CosmicGuide.tsx (dynamic import, ssr off). Props: `pose` (what the body is doing for the current stage), `still` (reduced motion).
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { useEffect, useRef } from "react";
import * as THREE from "three";

export type Pose = "idle" | "wave" | "gesture" | "celebrate" | "point" | "look" | "confident" | "cheer";

const WHITE = "#e9edfb";
const DARK = "#161a30";
const PURPLE = "#8f6bff";
const CYAN = "#36c8ff";
const ORANGE = "#ff8a3d";
const damp = THREE.MathUtils.damp;

// Joint targets per pose (radians). l = viewer-left arm (-x), r = the other. sh = shoulder, el = elbow. `occ` allows the occasional friendly wave.
interface PoseDef { lz: number; lx: number; lez: number; lex: number; rz: number; rx: number; rez: number; rex: number; hipL: number; hipR: number; kneeL: number; kneeR: number; yaw: number; pitch: number; occ: boolean; bob: number }
const POSES: Record<Pose, PoseDef> = {
  idle:      { lz: -0.32, lx: 0, lez: -0.22, lex: -0.25, rz: 0.3, rx: 0, rez: 0, rex: -0.35, hipL: -0.18, hipR: 0.04, kneeL: 0.4, kneeR: 0.55, yaw: 0, pitch: 0, occ: true, bob: 1 },
  wave:      { lz: -2.35, lx: 0, lez: -0.25, lex: -0.1, rz: 0.3, rx: 0, rez: 0, rex: -0.35, hipL: -0.18, hipR: 0.04, kneeL: 0.4, kneeR: 0.55, yaw: 0, pitch: 0, occ: false, bob: 1 },
  gesture:   { lz: -1.2, lx: 0.5, lez: -0.55, lex: -0.5, rz: 0.4, rx: 0.1, rez: 0.2, rex: -0.5, hipL: -0.15, hipR: 0.05, kneeL: 0.35, kneeR: 0.5, yaw: -0.2, pitch: 0, occ: false, bob: 1 },
  celebrate: { lz: -2.7, lx: 0, lez: -0.3, lex: 0, rz: 2.7, rx: 0, rez: 0.3, rex: 0, hipL: -0.35, hipR: 0.2, kneeL: 0.8, kneeR: 0.95, yaw: 0, pitch: -0.12, occ: false, bob: 2.4 },
  point:     { lz: -1.55, lx: 0.12, lez: -0.04, lex: 0, rz: 0.4, rx: 0, rez: 0, rex: -0.4, hipL: -0.12, hipR: 0.05, kneeL: 0.3, kneeR: 0.5, yaw: -0.35, pitch: 0, occ: false, bob: 1 },
  look:      { lz: -0.32, lx: 0, lez: -0.22, lex: -0.25, rz: 1.55, rx: 0.2, rez: 1.9, rex: -0.2, hipL: -0.1, hipR: 0.08, kneeL: 0.3, kneeR: 0.45, yaw: -0.4, pitch: -0.1, occ: false, bob: 0.8 },
  confident: { lz: -0.6, lx: 0, lez: 1.5, lex: -0.5, rz: 0.6, rx: 0, rez: -1.5, rex: -0.5, hipL: -0.05, hipR: 0.05, kneeL: 0.12, kneeR: 0.18, yaw: 0.12, pitch: -0.12, occ: false, bob: 0.7 },
  cheer:     { lz: -2.0, lx: 0, lez: -0.4, lex: 0, rz: 1.9, rx: 0, rez: 0.5, rex: 0, hipL: -0.25, hipR: 0.12, kneeL: 0.6, kneeR: 0.75, yaw: 0, pitch: 0, occ: false, bob: 1.8 },
};

// Fine woven-fabric bump so the suit is not flat plastic. Built once, on first use.
let fabric: THREE.CanvasTexture | null = null;
function fabricTexture() {
  if (fabric) return fabric;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#808080"; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 4) { g.fillStyle = i % 8 ? "#9a9a9a" : "#6c6c6c"; g.fillRect(i, 0, 2, 128); g.fillStyle = i % 8 ? "#8a8a8a" : "#767676"; g.fillRect(0, i, 128, 2); }
  fabric = new THREE.CanvasTexture(c);
  fabric.wrapS = fabric.wrapT = THREE.RepeatWrapping;
  fabric.repeat.set(5, 5);
  return fabric;
}

function Suit({ color = WHITE, rough = 0.55 }: { color?: string; rough?: number }) {
  return <meshStandardMaterial color={color} roughness={rough} metalness={0.06} bumpMap={fabricTexture()} bumpScale={0.9} envMapIntensity={0.9} />;
}
const Glow = ({ color, k = 1.6 }: { color: string; k?: number }) => <meshStandardMaterial color={color} emissive={color} emissiveIntensity={k} toneMapped={false} />;
const Metal = ({ color = "#b9c0dd" }: { color?: string }) => <meshStandardMaterial color={color} metalness={0.9} roughness={0.28} envMapIntensity={1.3} />;

/** A tube segment that hangs downward from its pivot (the group origin is the joint). */
function Seg({ r, len, taper = 0.88 }: { r: number; len: number; taper?: number }) {
  return (
    <mesh position={[0, -len / 2, 0]}>
      <cylinderGeometry args={[r, r * taper, len, 24, 1]} />
      <Suit />
    </mesh>
  );
}
const Joint = ({ r }: { r: number }) => <mesh><sphereGeometry args={[r, 20, 20]} /><Suit color="#c4cbe6" rough={0.5} /></mesh>;
/** Ribbed elastic cuff, like the wrists and ankles on a flight suit. */
const Cuff = ({ r, y }: { r: number; y: number }) => (
  <group position={[0, y, 0]}>
    {[0, 0.025, 0.05].map((o) => <mesh key={o} position={[0, -o, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[r, 0.011, 8, 28]} /><Suit color="#aab2d4" rough={0.7} /></mesh>)}
  </group>
);

function Arm({ sh, el, side }: { sh: React.RefObject<THREE.Group | null>; el: React.RefObject<THREE.Group | null>; side: 1 | -1 }) {
  return (
    <group ref={sh} position={[side * 0.5, 1.12, 0]}>
      <Joint r={0.17} />
      <mesh position={[0, 0.02, 0]} scale={[1.2, 0.9, 1.1]}><sphereGeometry args={[0.16, 20, 20]} /><Suit /></mesh>
      <Seg r={0.125} len={0.56} />
      <mesh position={[0, -0.28, 0]}><torusGeometry args={[0.125, 0.012, 8, 28]} /><Glow color={side < 0 ? PURPLE : CYAN} k={1.4} /></mesh>
      {/* mission patch on the upper arm */}
      <mesh position={[side * 0.003, -0.17, 0.123]} rotation={[0, side * 0.08, 0]}><boxGeometry args={[0.1, 0.07, 0.012]} /><meshStandardMaterial color="#1b2142" roughness={0.6} /></mesh>
      <mesh position={[side * 0.003, -0.17, 0.131]}><boxGeometry args={[0.07, 0.012, 0.004]} /><Glow color={side < 0 ? CYAN : ORANGE} k={1.1} /></mesh>
      <group ref={el} position={[0, -0.56, 0]}>
        <Joint r={0.12} />
        <Seg r={0.11} len={0.5} taper={0.8} />
        <Cuff r={0.095} y={-0.43} />
        {/* wrist ring + glove */}
        <mesh position={[0, -0.52, 0]}><cylinderGeometry args={[0.1, 0.1, 0.07, 20]} /><Metal /></mesh>
        <mesh position={[0, -0.555, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.1, 0.008, 8, 28]} /><Glow color={ORANGE} k={0.9} /></mesh>
        <group position={[0, -0.64, 0]}>
          <mesh scale={[1, 1.2, 0.8]}><sphereGeometry args={[0.1, 20, 20]} /><Suit color="#d6dbef" rough={0.7} /></mesh>
          <mesh position={[side * 0.07, -0.08, 0.02]} rotation={[0, 0, side * 0.35]}><capsuleGeometry args={[0.028, 0.1, 6, 10]} /><Suit color="#d6dbef" rough={0.7} /></mesh>
          {[-0.04, -0.013, 0.013, 0.04].map((x) => <mesh key={x} position={[x, -0.14, 0.01]}><capsuleGeometry args={[0.02, 0.09, 6, 10]} /><Suit color="#d6dbef" rough={0.7} /></mesh>)}
        </group>
      </group>
    </group>
  );
}

function Leg({ hip, knee, side }: { hip: React.RefObject<THREE.Group | null>; knee: React.RefObject<THREE.Group | null>; side: 1 | -1 }) {
  return (
    <group ref={hip} position={[side * 0.21, 0.02, 0]}>
      <Joint r={0.2} />
      <Seg r={0.2} len={0.78} taper={0.78} />
      <mesh position={[0, -0.4, 0]}><torusGeometry args={[0.16, 0.011, 8, 28]} /><Glow color={CYAN} k={1.2} /></mesh>
      {/* cargo pocket */}
      <mesh position={[side * 0.17, -0.42, 0.06]}><boxGeometry args={[0.05, 0.22, 0.2]} /><Suit color="#cfd4ea" rough={0.6} /></mesh>
      <group ref={knee} position={[0, -0.78, 0]}>
        <mesh scale={[1, 0.9, 1.1]}><sphereGeometry args={[0.16, 20, 20]} /><Suit color="#c4cbe6" rough={0.5} /></mesh>
        <mesh position={[0, 0, 0.14]}><boxGeometry args={[0.16, 0.12, 0.05]} /><Metal /></mesh>
        <Seg r={0.15} len={0.7} taper={0.72} />
        <Cuff r={0.105} y={-0.62} />
        {/* boot */}
        <group position={[0, -0.78, 0.03]}>
          <mesh position={[0, 0, 0.08]} scale={[1, 0.62, 1.55]}><sphereGeometry args={[0.15, 24, 20]} /><Suit color="#eef0fa" rough={0.5} /></mesh>
          <mesh position={[0, -0.09, 0.1]}><boxGeometry args={[0.28, 0.05, 0.5]} /><meshStandardMaterial color={DARK} roughness={0.6} /></mesh>
          <mesh position={[0, 0.02, 0.2]}><boxGeometry args={[0.22, 0.02, 0.08]} /><Glow color={PURPLE} k={1.3} /></mesh>
        </group>
      </group>
    </group>
  );
}

const STARS: [number, number, number][] = [[-0.16, 0.1, 0.43], [0.12, 0.16, 0.4], [0.18, 0.02, 0.43], [-0.05, 0.2, 0.37], [-0.2, -0.04, 0.43], [0.02, 0.06, 0.45]];

function Astronaut({ pose, still }: { pose: Pose; still: boolean }) {
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const shL = useRef<THREE.Group>(null), elL = useRef<THREE.Group>(null);
  const shR = useRef<THREE.Group>(null), elR = useRef<THREE.Group>(null);
  const hipL = useRef<THREE.Group>(null), kneeL = useRef<THREE.Group>(null);
  const hipR = useRef<THREE.Group>(null), kneeR = useRef<THREE.Group>(null);
  const pulse = useRef<THREE.MeshStandardMaterial>(null);
  const poseRef = useRef<Pose>(pose);
  useEffect(() => { poseRef.current = pose; }, [pose]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime, m = still ? 0 : 1;
    const P = POSES[poseRef.current];
    // an occasional friendly wave in the idle pose: three seconds out of every ten, eased in and out
    const ph = t % 10, occ = P.occ ? m * (ph < 3 ? Math.sin((Math.PI * ph) / 3) : 0) : 0;
    const waving = poseRef.current === "wave" ? m : occ;
    const k = 4; // how quickly joints settle into a new pose
    const root_ = root.current;
    if (root_) {
      root_.position.y = Math.sin(t * 0.7 * P.bob) * 0.1 * m * P.bob;
      root_.rotation.y = damp(root_.rotation.y, -0.28 + state.pointer.x * 0.35 + Math.sin(t * 0.35) * 0.1 * m, 2.5, dt);
      root_.rotation.x = damp(root_.rotation.x, 0.06 - state.pointer.y * 0.1 + Math.sin(t * 0.5) * 0.04 * m, 2.5, dt);
      root_.rotation.z = Math.sin(t * 0.42) * 0.05 * m;
    }
    if (head.current) { head.current.rotation.y = damp(head.current.rotation.y, P.yaw + state.pointer.x * 0.22, 3, dt); head.current.rotation.x = damp(head.current.rotation.x, P.pitch - state.pointer.y * 0.1, 3, dt); }
    const talk = poseRef.current === "gesture" ? Math.sin(t * 2.2) * 0.18 * m : 0; // open-palm talking gesture
    if (shL.current) { shL.current.rotation.z = damp(shL.current.rotation.z, P.lz - occ * 2.1 + Math.sin(t * 0.9) * 0.05 * m, k, dt); shL.current.rotation.x = damp(shL.current.rotation.x, P.lx + talk, k, dt); }
    if (elL.current) { elL.current.rotation.z = damp(elL.current.rotation.z, P.lez - occ * 0.15 + Math.sin(t * 7) * 0.4 * waving, 8, dt); elL.current.rotation.x = damp(elL.current.rotation.x, P.lex, k, dt); }
    const flap = poseRef.current === "celebrate" || poseRef.current === "cheer" ? Math.sin(t * 5) * 0.12 * m : 0;
    if (shR.current) { shR.current.rotation.z = damp(shR.current.rotation.z, P.rz + Math.sin(t * 0.8 + 1) * 0.07 * m + flap, k, dt); shR.current.rotation.x = damp(shR.current.rotation.x, P.rx + Math.sin(t * 0.6) * 0.1 * m, k, dt); }
    if (elR.current) { elR.current.rotation.z = damp(elR.current.rotation.z, P.rez, k, dt); elR.current.rotation.x = damp(elR.current.rotation.x, P.rex + Math.sin(t * 0.8 + 2) * 0.1 * m, k, dt); }
    if (hipL.current) { hipL.current.rotation.x = damp(hipL.current.rotation.x, P.hipL + Math.sin(t * 0.7) * 0.1 * m, k, dt); hipL.current.rotation.z = -0.07; }
    if (hipR.current) { hipR.current.rotation.x = damp(hipR.current.rotation.x, P.hipR + Math.sin(t * 0.7 + 1.4) * 0.1 * m, k, dt); hipR.current.rotation.z = 0.07; }
    if (kneeL.current) kneeL.current.rotation.x = damp(kneeL.current.rotation.x, P.kneeL + Math.sin(t * 0.7 + 0.5) * 0.1 * m, k, dt);
    if (kneeR.current) kneeR.current.rotation.x = damp(kneeR.current.rotation.x, P.kneeR + Math.sin(t * 0.7 + 1.9) * 0.1 * m, k, dt);
    if (pulse.current) pulse.current.emissiveIntensity = 1.3 + Math.sin(t * 2.2) * 0.5 * m;
  });

  return (
    <group ref={root} position={[0, -0.05, 0]}>
      {/* torso */}
      <mesh position={[0, 0.68, 0]} scale={[1.18, 1, 0.8]}><capsuleGeometry args={[0.34, 0.5, 14, 28]} /><Suit /></mesh>
      <mesh position={[0, 0.2, 0]} scale={[1.12, 1, 0.82]}><cylinderGeometry args={[0.31, 0.3, 0.28, 28]} /><Suit color="#d3d8ec" /></mesh>
      {/* waist ring + belt hardware */}
      <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.16, 0.82, 1]}><torusGeometry args={[0.32, 0.028, 12, 40]} /><Glow color={CYAN} k={1.7} /></mesh>
      <mesh position={[0, 0.3, 0.28]}><boxGeometry args={[0.12, 0.08, 0.05]} /><Metal /></mesh>
      {/* instrument chest box with dials, like a real EVA control unit */}
      <mesh position={[0, 0.9, 0.31]}><boxGeometry args={[0.4, 0.26, 0.1]} /><Suit color="#cdd3ec" rough={0.4} /></mesh>
      <mesh position={[0, 0.94, 0.365]}><boxGeometry args={[0.28, 0.09, 0.012]} /><meshStandardMaterial color={DARK} roughness={0.25} metalness={0.6} /></mesh>
      <mesh position={[-0.06, 0.94, 0.373]}><boxGeometry args={[0.08, 0.035, 0.004]} /><Glow color={CYAN} /></mesh>
      <mesh position={[0.07, 0.94, 0.373]}><boxGeometry args={[0.08, 0.035, 0.004]} /><Glow color={PURPLE} /></mesh>
      {[-0.1, 0.1].map((x) => <mesh key={x} position={[x, 0.84, 0.375]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.032, 0.032, 0.03, 16]} /><Metal /></mesh>)}
      <mesh position={[0, 0.84, 0.372]}><boxGeometry args={[0.08, 0.012, 0.01]} /><meshStandardMaterial ref={pulse} color={CYAN} emissive={CYAN} emissiveIntensity={1.3} toneMapped={false} /></mesh>
      <mesh position={[0.17, 0.78, 0.31]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.06, 16]} /><Suit color="#ff9a55" rough={0.4} /></mesh>
      {/* chest light strips following the ribs */}
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.3, 0.7, 0.18]} rotation={[0, s * 0.8, 0]}><boxGeometry args={[0.02, 0.42, 0.012]} /><Glow color={s < 0 ? PURPLE : CYAN} k={1.5} /></mesh>)}
      {/* neck ring */}
      <mesh position={[0, 1.27, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.2, 0.05, 14, 32]} /><Metal /></mesh>
      {/* life-support pack */}
      <group position={[0, 0.72, -0.34]}>
        <mesh><boxGeometry args={[0.66, 0.86, 0.3]} /><Suit color="#c6ccea" rough={0.6} /></mesh>
        <mesh position={[0, 0.1, -0.16]}><boxGeometry args={[0.5, 0.5, 0.04]} /><meshStandardMaterial color={DARK} roughness={0.4} metalness={0.5} /></mesh>
        <mesh position={[-0.12, 0.12, -0.185]}><boxGeometry args={[0.06, 0.36, 0.01]} /><Glow color={PURPLE} /></mesh>
        <mesh position={[0.12, 0.12, -0.185]}><boxGeometry args={[0.06, 0.36, 0.01]} /><Glow color={CYAN} /></mesh>
        <mesh position={[0.36, 0.1, 0]}><boxGeometry args={[0.05, 0.6, 0.2]} /><Metal color="#9aa3cc" /></mesh>
        <mesh position={[-0.36, 0.1, 0]}><boxGeometry args={[0.05, 0.6, 0.2]} /><Metal color="#9aa3cc" /></mesh>
        {[-0.18, 0.18].map((x) => <mesh key={x} position={[x, -0.52, -0.02]}><cylinderGeometry args={[0.07, 0.085, 0.2, 16]} /><Metal color="#7f88b4" /></mesh>)}
      </group>

      {/* head and helmet */}
      <group ref={head} position={[0, 1.58, 0.02]}>
        <mesh scale={[1, 1.04, 1.02]}><sphereGeometry args={[0.4, 48, 48]} /><Suit color="#eff2fc" rough={0.32} /></mesh>
        {/* sun-shield lip above the visor */}
        <mesh position={[0, 0.17, 0.12]} rotation={[-0.25, 0, 0]} scale={[1, 0.5, 1]}><sphereGeometry args={[0.41, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2.4]} /><Suit color="#dfe4f6" rough={0.28} /></mesh>
        {/* mirrored visor: a dark chrome shell standing proud of the helmet */}
        <mesh position={[0, -0.02, 0.1]} scale={[0.9, 0.74, 0.86]}>
          <sphereGeometry args={[0.38, 48, 48, 0, Math.PI * 2, 0, Math.PI]} />
          <meshPhysicalMaterial color="#05060f" metalness={1} roughness={0.035} clearcoat={1} clearcoatRoughness={0.03} envMapIntensity={2.2} />
        </mesh>
        {/* a starfield and a rose-violet nebula glow reflected in the glass */}
        {STARS.map(([x, y, z], i) => <mesh key={i} position={[x, y - 0.02, z]}><sphereGeometry args={[i % 2 ? 0.008 : 0.012, 6, 6]} /><meshBasicMaterial color={i % 3 ? "#ffffff" : "#ffb98a"} toneMapped={false} /></mesh>)}
        <mesh position={[0, -0.17, 0.4]} rotation={[0.18, 0, 0]} scale={[0.78, 0.28, 0.3]}><sphereGeometry args={[0.3, 24, 16]} /><meshBasicMaterial color="#c34fd8" transparent opacity={0.4} toneMapped={false} /></mesh>
        {/* visor rim */}
        <mesh position={[0, -0.02, 0.37]} scale={[0.88, 0.7, 1]}><torusGeometry args={[0.32, 0.016, 12, 56]} /><Metal color="#d3d8ee" /></mesh>
        <mesh position={[0, -0.02, 0.375]} scale={[0.85, 0.67, 1]}><torusGeometry args={[0.3, 0.006, 8, 56]} /><Glow color={CYAN} k={1.1} /></mesh>
        {/* comms ear caps */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 0.4, 0.0, 0.0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.085, 0.085, 0.08, 24]} /><Metal /></mesh>
            <mesh position={[s * 0.045, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 0.02, 20]} /><Glow color={s < 0 ? PURPLE : CYAN} k={1.1} /></mesh>
          </group>
        ))}
        <mesh position={[0, 0.4, 0.06]} scale={[1, 0.55, 1]}><sphereGeometry args={[0.07, 14, 14]} /><Glow color={PURPLE} k={1.4} /></mesh>
      </group>

      <Arm sh={shL} el={elL} side={-1} />
      <Arm sh={shR} el={elR} side={1} />
      <Leg hip={hipL} knee={kneeL} side={-1} />
      <Leg hip={hipR} knee={kneeR} side={1} />
    </group>
  );
}

export default function AstronautScene({ pose, still }: { pose: Pose; still: boolean }) {
  return (
    <Canvas dpr={[1, 1.8]} camera={{ position: [0, 0.4, 11.4], fov: 30 }} gl={{ alpha: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping }} style={{ background: "transparent" }} aria-hidden>
      <ambientLight intensity={0.5} color="#9aa8ff" />
      <directionalLight position={[2.5, 4, 5]} intensity={2.2} color="#dfe6ff" />
      <pointLight position={[-3.2, 1.2, -1.5]} intensity={22} color={PURPLE} distance={10} />
      <pointLight position={[3.2, -0.5, 0.8]} intensity={16} color="#ff5fc8" distance={9} />
      <pointLight position={[0, 2.5, 3]} intensity={8} color={CYAN} distance={8} />
      {/* studio-style reflections for the visor, joints and metal: made on the spot, nothing downloaded */}
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={3.2} color="#d6dcff" position={[0, 4, 3]} scale={[8, 2, 1]} />
        <Lightformer form="rect" intensity={4.5} color={PURPLE} position={[-4, 0.5, 1]} scale={[1.6, 6, 1]} />
        <Lightformer form="rect" intensity={4.5} color="#ff5fc8" position={[4, 0, 1]} scale={[1.6, 6, 1]} />
        <Lightformer form="ring" intensity={2} color="#b9c6ff" position={[0, 0.5, 4]} scale={3} />
      </Environment>
      <Astronaut pose={pose} still={still} />
    </Canvas>
  );
}
