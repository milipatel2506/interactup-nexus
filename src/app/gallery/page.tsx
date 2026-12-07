"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { GALLERY } from "@/lib/content";
import { Hero3D } from "@/components/Hero3D";

const TAGS = ["All", "Debate", "Workshop", "Summit", "Circle"] as const;

export default function GalleryPage() {
  const [tag, setTag] = useState<(typeof TAGS)[number]>("All");
  const [open, setOpen] = useState<number | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const items = GALLERY.filter((g) => tag === "All" || g.tag === tag);
  const cur = open !== null ? items[open] : null;

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  const step = (n: number) => setOpen((i) => (i === null ? null : (i + n + items.length) % items.length));

  return (
    <div className="relative mx-auto max-w-6xl px-4 py-12">
      <Hero3D variant="crystal" tint="#9a8cff" tint2="#ffd6ff" />
      <h1 className="text-3xl font-bold">Gallery</h1>
      <p className="mt-2 max-w-2xl text-muted">Moments from debates, workshops, summits and circles. Demo tiles stand in for event photos.</p>
      <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Filter by type">
        {TAGS.map((t) => <button key={t} className={`btn ${tag === t ? "btn-primary" : ""}`} aria-pressed={tag === t} onClick={() => setTag(t)}>{t}</button>)}
      </div>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((g, i) => (
          <li key={g.id}>
            <button onClick={() => setOpen(i)} className="card group block w-full overflow-hidden text-left" aria-label={`Open ${g.title}`}>
              <div className="aspect-[4/3] transition group-hover:scale-105" style={{ background: `linear-gradient(135deg, hsl(${g.hue} 70% 45%), hsl(${(g.hue + 60) % 360} 70% 30%))` }} />
              <div className="p-3"><p className="text-sm font-semibold">{g.title}</p><p className="text-xs text-muted">{g.tag} · {g.city}</p></div>
            </button>
          </li>
        ))}
      </ul>

      <dialog ref={dlg} onClose={() => setOpen(null)} onClick={(e) => { if (e.target === dlg.current) setOpen(null); }} onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }} aria-label="Gallery viewer" className="m-auto w-[min(92vw,720px)] rounded-2xl border border-line bg-surface p-0 text-fg backdrop:bg-black/70">
        {cur && (
          <div>
            <div className="aspect-video" style={{ background: `linear-gradient(135deg, hsl(${cur.hue} 70% 45%), hsl(${(cur.hue + 60) % 360} 70% 30%))` }} />
            <div className="flex items-start justify-between gap-3 p-5">
              <div><h2 className="text-lg font-semibold">{cur.title}</h2><p className="mt-1 text-sm text-muted">{cur.caption}</p><p className="mt-1 text-xs text-muted">{cur.tag} · {cur.city} · {(open ?? 0) + 1} of {items.length}</p></div>
              <div className="flex gap-2">
                <button className="btn !p-2" aria-label="Previous" onClick={() => step(-1)}><ChevronLeft size={16} /></button>
                <button className="btn !p-2" aria-label="Next" onClick={() => step(1)}><ChevronRight size={16} /></button>
                <button className="btn !p-2" aria-label="Close" onClick={() => setOpen(null)}><X size={16} /></button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
