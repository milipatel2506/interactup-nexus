"use client";
// Shown instead of the 3D canvas when WebGL is unavailable: six CSS planets that behave like the real ones (hover, select).
// Caller: GalaxyExperience.tsx. Reads PLANETS from ./data; reports hover/select through callbacks. No other side effects.
import { PLANETS, type PlanetId } from "./data";

export function GalaxyFallback({ selected, onHover, onSelect }: { selected: PlanetId | null; onHover: (id: PlanetId | null) => void; onSelect: (id: PlanetId | null) => void }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_50%_40%,#1b1450_0%,#05061a_60%,#02030a_100%)] px-4">
      <ul className="grid max-w-3xl grid-cols-2 gap-6 pt-24 sm:grid-cols-3 sm:gap-10" aria-label="The six worlds">
        {PLANETS.map((p) => (
          <li key={p.id} className="grid justify-items-center gap-2">
            <button
              type="button"
              aria-pressed={selected === p.id}
              aria-label={`${p.name}: ${p.tag}`}
              onMouseEnter={() => onHover(p.id)}
              onMouseLeave={() => onHover(null)}
              onFocus={() => onHover(p.id)}
              onBlur={() => onHover(null)}
              onClick={() => onSelect(p.id)}
              className="h-24 w-24 rounded-full border border-white/25 transition-transform hover:scale-110 focus-visible:scale-110 sm:h-28 sm:w-28"
              style={{ background: `radial-gradient(circle at 32% 28%, ${p.color2}, ${p.color} 70%)`, boxShadow: `0 0 40px -6px ${p.color2}` }}
            />
            <span className="text-xs font-semibold tracking-[0.2em] text-white">{p.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
