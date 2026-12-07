// Shuffled "deck" of Speak Booth questions: every draw is random and no question repeats until all have been used.
// The used list lives in localStorage so it also holds across visits. Callers: src/app/coach/page.tsx.
import { TOPICS } from "./coach";

const KEY = "iu-topics-seen";
const listeners = new Set<() => void>();
let current: string | null = null;

const load = (): number[] => {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "[]"); return Array.isArray(v) ? v.filter((n) => Number.isInteger(n) && n >= 0 && n < TOPICS.length) : []; } catch { return []; }
};

function draw(): string {
  let seen = load();
  let pool = TOPICS.map((_, i) => i).filter((i) => !seen.includes(i));
  if (pool.length === 0) { const last = seen.at(-1); seen = []; pool = TOPICS.map((_, i) => i).filter((i) => i !== last); }
  const pick = pool[Math.floor(Math.random() * pool.length)];
  try { localStorage.setItem(KEY, JSON.stringify([...seen, pick])); } catch { /* storage unavailable: still random */ }
  return TOPICS[pick];
}

export const subscribeTopic = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const currentTopic = (): string => (current ??= draw());
export const serverTopic = (): string => "Drawing your surprise topic…";
export function nextTopic() { current = draw(); listeners.forEach((l) => l()); }
