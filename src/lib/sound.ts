// Interface sound engine. Every sound is synthesised with the Web Audio API (no audio files to ship).
// Caller: src/components/SoundLayer.tsx (global click/hover/status listeners) and the mute button in Shell.
// Persists only the on/off choice in localStorage "iu-sound". Browsers require a user gesture before audio can start,
// and every sound here is triggered from one, so no autoplay is attempted.

export type SoundName = "tap" | "primary" | "nav" | "toggle-on" | "toggle-off" | "open" | "close" | "success" | "error" | "hover" | "stamp" | "whoosh" | "flip";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled: boolean | null = null;
let lastHover = 0;
const listeners = new Set<() => void>();

export function soundEnabled(): boolean {
  if (enabled === null) {
    try { enabled = window.localStorage.getItem("iu-sound") !== "off"; } catch { enabled = true; }
  }
  return enabled;
}
export function setSoundEnabled(on: boolean) {
  enabled = on;
  try { window.localStorage.setItem("iu-sound", on ? "on" : "off"); } catch { /* storage blocked */ }
  listeners.forEach((l) => l());
  if (on) play("toggle-on");
}
export function subscribeSound(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

function audio(): { c: AudioContext; out: GainNode } | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return master ? { c: ctx, out: master } : null;
}

interface Tone { f: number; to?: number; t?: number; d: number; v?: number; type?: OscillatorType; detune?: number }

function tone(c: AudioContext, out: AudioNode, o: Tone) {
  const start = c.currentTime + (o.t ?? 0);
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.f, start);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, start + o.d);
  if (o.detune) osc.detune.value = o.detune;
  const v = o.v ?? 0.25;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(v, start + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, start + o.d);
  osc.connect(g).connect(out);
  osc.start(start);
  osc.stop(start + o.d + 0.03);
}

function noise(c: AudioContext, out: AudioNode, o: { t?: number; d: number; from: number; to: number; v?: number; q?: number }) {
  const start = c.currentTime + (o.t ?? 0);
  const len = Math.ceil(c.sampleRate * o.d);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = o.q ?? 1.2;
  f.frequency.setValueAtTime(o.from, start);
  f.frequency.exponentialRampToValueAtTime(o.to, start + o.d);
  const g = c.createGain();
  const v = o.v ?? 0.18;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(v, start + o.d * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, start + o.d);
  src.connect(f).connect(g).connect(out);
  src.start(start);
}

// Note frequencies (Hz) used for the melodic cues.
const N = { C5: 523.25, E5: 659.25, G5: 783.99, B5: 987.77, C6: 1046.5, E6: 1318.5, A4: 440, D5: 587.33 };

export function play(name: SoundName) {
  if (!soundEnabled()) return;
  const a = audio();
  if (!a) return;
  const { c, out } = a;
  switch (name) {
    case "tap": // soft glass tick
      tone(c, out, { f: 1200, to: 700, d: 0.07, v: 0.22 });
      tone(c, out, { f: 2400, to: 1500, d: 0.04, v: 0.06, type: "triangle" });
      break;
    case "primary": // bright two-note chime
      tone(c, out, { f: N.E5, d: 0.22, v: 0.2 });
      tone(c, out, { f: N.B5, t: 0.07, d: 0.34, v: 0.2 });
      tone(c, out, { f: N.E6, t: 0.07, d: 0.3, v: 0.05, type: "triangle" });
      break;
    case "nav": // airy swoosh with a low body
      noise(c, out, { d: 0.22, from: 500, to: 3200, v: 0.16 });
      tone(c, out, { f: 220, to: 330, d: 0.18, v: 0.12 });
      break;
    case "toggle-on":
      tone(c, out, { f: 520, d: 0.06, v: 0.2, type: "square" });
      tone(c, out, { f: 780, t: 0.05, d: 0.09, v: 0.18, type: "square" });
      break;
    case "toggle-off":
      tone(c, out, { f: 780, d: 0.06, v: 0.2, type: "square" });
      tone(c, out, { f: 480, t: 0.05, d: 0.1, v: 0.18, type: "square" });
      break;
    case "open": // rising bloom
      tone(c, out, { f: 300, to: 900, d: 0.22, v: 0.16 });
      noise(c, out, { d: 0.2, from: 800, to: 4000, v: 0.07 });
      break;
    case "close":
      tone(c, out, { f: 800, to: 280, d: 0.2, v: 0.15 });
      break;
    case "success": // C major arpeggio
      [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(c, out, { f, t: i * 0.07, d: 0.3, v: 0.17 }));
      break;
    case "error": // low descending buzz
      tone(c, out, { f: 220, to: 130, d: 0.28, v: 0.2, type: "sawtooth" });
      tone(c, out, { f: 165, to: 98, t: 0.05, d: 0.26, v: 0.1, type: "square" });
      break;
    case "stamp": // thud plus ring
      tone(c, out, { f: 140, to: 50, d: 0.18, v: 0.45 });
      noise(c, out, { d: 0.08, from: 1800, to: 600, v: 0.2 });
      tone(c, out, { f: N.A4 * 2, t: 0.04, d: 0.4, v: 0.06 });
      break;
    case "flip": // card turning in the air: papery swish rising then falling, then a soft landing tap
      noise(c, out, { d: 0.16, from: 1200, to: 6000, v: 0.14, q: 0.5 });
      noise(c, out, { t: 0.14, d: 0.2, from: 5200, to: 1500, v: 0.11, q: 0.5 });
      noise(c, out, { t: 0.34, d: 0.07, from: 900, to: 400, v: 0.2, q: 1.8 });
      tone(c, out, { f: 190, to: 110, t: 0.34, d: 0.09, v: 0.1, type: "sine" });
      break;
    case "whoosh":
      noise(c, out, { d: 0.45, from: 300, to: 5000, v: 0.2, q: 0.7 });
      break;
    case "hover": {
      const now = performance.now();
      if (now - lastHover < 90) return;
      lastHover = now;
      tone(c, out, { f: 1800, d: 0.025, v: 0.04, type: "triangle" });
      break;
    }
  }
}

/** Chooses a sound for a clicked control from its role and markup. A data-sound attribute always wins. */
export function soundForElement(el: Element): SoundName {
  const explicit = el.getAttribute("data-sound");
  if (explicit) return explicit as SoundName;
  if (el instanceof HTMLAnchorElement && el.getAttribute("href")?.startsWith("/")) return "nav";
  const label = (el.getAttribute("aria-label") ?? "").toLowerCase();
  if (label.includes("theme") || label.includes("sound")) return "toggle-on";
  if (el.hasAttribute("aria-pressed")) return el.getAttribute("aria-pressed") === "true" ? "toggle-off" : "toggle-on";
  if (label.includes("menu") || label.includes("search") || el.getAttribute("aria-expanded") === "false") return "open";
  if (label.includes("close") || el.getAttribute("aria-expanded") === "true") return "close";
  if (el.classList.contains("btn-primary")) return "primary";
  return "tap";
}
