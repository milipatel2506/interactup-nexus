"use client";
// Global interface sounds: click, hover, and status/alert announcements. Mounted once by Shell.
// SoundToggle is the header mute button. Sound logic lives in src/lib/sound.ts.
import { useEffect, useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { play, setSoundEnabled, soundEnabled, soundForElement, subscribeSound } from "@/lib/sound";

const CLICKABLE = "a[href], button, [role='button'], summary, [role='option'], label.cursor-pointer";

export function SoundLayer() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest(CLICKABLE);
      if (!el || (el as HTMLButtonElement).disabled) return;
      if (el.closest("[data-silent]") || el.getAttribute("data-sound") === "none") return;
      play(soundForElement(el));
    };
    let lastHovered: Element | null = null;
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const el = (e.target as Element | null)?.closest(".btn, nav a");
      if (el && el !== lastHovered) play("hover");
      lastHovered = el ?? null;
    };
    // Success and error cues follow the accessible announcements the pages already render.
    const obs = new MutationObserver((muts) => {
      for (const m of muts) {
        m.addedNodes.forEach((n) => {
          if (!(n instanceof Element)) return;
          const hit = n.matches("[role='alert']") ? n : n.querySelector("[role='alert']");
          if (hit && hit.textContent?.trim()) return play("error");
          const ok = n.matches("[role='status']") ? n : n.querySelector("[role='status']");
          if (ok && ok.textContent?.trim()) play("success");
        });
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("click", onClick, true);
    document.addEventListener("pointerover", onOver, true);
    return () => {
      obs.disconnect();
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("pointerover", onOver, true);
    };
  }, []);
  return null;
}

export function SoundToggle() {
  const on = useSyncExternalStore(subscribeSound, soundEnabled, () => true);
  return (
    <button className="btn !p-2" aria-label={on ? "Mute interface sounds" : "Turn on interface sounds"} aria-pressed={on} data-sound="none" onClick={() => setSoundEnabled(!on)}>
      {on ? <Volume2 size={16} /> : <VolumeX size={16} />}
    </button>
  );
}
