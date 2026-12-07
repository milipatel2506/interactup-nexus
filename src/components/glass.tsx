"use client";
// Liquid-glass UI kit inspired by the reference images: segmented tabs with a sliding glass thumb, and a glass switch.
// Callers: src/app/events/page.tsx (GlassTabs) and any page needing a toggle (GlassSwitch).
import { LayoutGroup, motion } from "framer-motion";
import { useId } from "react";
import { Search, X } from "lucide-react";

export function GlassTabs<T extends string>({ options, value, onChange, label, format }: { options: readonly T[]; value: T; onChange: (v: T) => void; label: string; format?: (v: T) => string }) {
  const id = useId();
  return (
    <LayoutGroup id={id}>
      <div role="radiogroup" aria-label={label} className="glass-bar inline-flex max-w-full flex-wrap items-center gap-1 !rounded-[26px] p-1.5">
        {options.map((o) => {
          const on = o === value;
          return (
            <button key={o} role="radio" aria-checked={on} data-sound="toggle-on" onClick={() => onChange(o)} className={`relative rounded-full px-4 py-1.5 text-sm font-semibold capitalize transition-colors ${on ? "text-white" : "text-muted hover:text-fg"}`}>
              {on && <motion.span layoutId="glass-thumb" transition={{ type: "spring", stiffness: 420, damping: 32 }} className="glass-thumb absolute inset-0 -z-0 rounded-full" />}
              <span className="relative z-10">{format ? format(o) : o}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

export function GlassSwitch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={checked} aria-label={label} data-sound={checked ? "toggle-off" : "toggle-on"} onClick={() => onChange(!checked)} className="glass-switch" data-on={checked}>
      <motion.span layout transition={{ type: "spring", stiffness: 500, damping: 30 }} className="glass-switch-knob" />
    </button>
  );
}

/** Water-drop glass search bar: a lens glint that swells on focus, with a clear button. */
export function GlassSearch({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label: string }) {
  return (
    <label className="glass-search group">
      <span className="glass-search-lens" aria-hidden><Search size={16} /></span>
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label} className="glass-search-input" autoComplete="off" />
      {value && <button type="button" data-sound="close" aria-label="Clear search" onClick={() => onChange("")} className="grid size-7 place-items-center rounded-full text-muted hover:text-fg"><X size={14} /></button>}
    </label>
  );
}
