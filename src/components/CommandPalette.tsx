"use client";
// Ctrl/Cmd+K palette: search pages, events, circles and chapters, run quick actions, or ask in plain language.
// Mounted by src/components/Shell.tsx. Reads the store; "Ask" posts to /api/concierge (Claude with local fallback).
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CornerDownLeft, Flame, MessageCircle, Search, Sparkles, UserRound } from "lucide-react";
import { PAGE_INDEX, rank, tokens, type ConciergeAnswer, type IndexItem } from "@/lib/concierge";
import { PERSONAS, choosePersona } from "@/lib/persona";
import { actions, selectMe, useStore } from "@/lib/store";

function flipTheme() {
  const n = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = n;
  try { localStorage.setItem("iu-theme", n); } catch { /* storage blocked */ }
}

interface Row { key: string; title: string; sub: string; kind: "Page" | "Event" | "Circle" | "Chapter" | "Action"; run: () => void }

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const s = useStore();
  const me = selectMe(s);
  const dlg = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [ask, setAsk] = useState<ConciergeAnswer | null>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    if (open && !d.open) { d.showModal(); input.current?.focus(); }
    if (!open && d.open) d.close();
  }, [open]);

  const go = (href: string) => { onClose(); router.push(href); };

  const rows = useMemo<Row[]>(() => {
    const dynamic: IndexItem[] = [
      ...s.events.map((e) => ({ href: "/events", title: e.title, blurb: `Event · ${e.kind} · ${e.mode.replace("_", " ")}`, keywords: `${e.kind} ${e.mode} ${e.description}`.toLowerCase() })),
      ...s.circles.map((c) => ({ href: "/circles", title: c.name, blurb: `Circle · ${c.theme}`, keywords: `${c.theme} ${c.description}`.toLowerCase() })),
      ...s.chapters.map((c) => ({ href: "/atlas", title: `${c.city} chapter`, blurb: `Chapter · ${c.college}`, keywords: `${c.city} ${c.state} ${c.college}`.toLowerCase() })),
    ];
    const kindOf = (blurb: string): Row["kind"] => (blurb.startsWith("Event") ? "Event" : blurb.startsWith("Circle") ? "Circle" : blurb.startsWith("Chapter") ? "Chapter" : "Page");
    const base = query.trim() ? rank(query, [...PAGE_INDEX, ...dynamic]).slice(0, 7).map((r) => r.item) : PAGE_INDEX.slice(0, 6);
    const pageRows: Row[] = base.map((i) => ({ key: `${i.href}-${i.title}`, title: i.title, sub: i.blurb, kind: kindOf(i.blurb), run: () => go(i.href) }));

    const acts: { label: string; hint: string; words: string; run: () => void; icon?: boolean }[] = [
      { label: "Toggle light or dark theme", hint: "Action", words: "theme dark light mode appearance", run: () => { flipTheme(); onClose(); } },
      ...(me ? [
        { label: "Check in for today", hint: "Earn XP and keep your streak", words: "check in checkin streak xp daily", run: () => { actions.checkIn(); onClose(); } },
        { label: "Sign out", hint: `Signed in as ${me.full_name}`, words: "sign out logout log out", run: () => { actions.signOut(); onClose(); } },
      ] : [{ label: "Sign in or join", hint: "Create your passport", words: "sign in login join register", run: () => go("/signin") }]),
      ...PERSONAS.map((p) => ({ label: `Show me the site as a ${p.label.toLowerCase()}`, hint: "Choose your path", words: `path persona ${p.id} ${p.label.toLowerCase()} view`, run: () => { choosePersona(p.id); go("/"); } })),
      { label: "Reset demo data", hint: "Restore the seeded demo", words: "reset demo data restore clear", run: () => { actions.resetDemo(); onClose(); } },
    ];
    const ts = tokens(query);
    const actRows: Row[] = acts
      .filter((a) => (ts.length === 0 ? a.label.startsWith("Toggle") || a.label.startsWith("Check") || a.label.startsWith("Sign") : ts.some((t) => `${a.label} ${a.words}`.toLowerCase().includes(t))))
      .slice(0, 4)
      .map((a) => ({ key: `act-${a.label}`, title: a.label, sub: a.hint, kind: "Action" as const, run: a.run }));
    return [...pageRows, ...actRows];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, s.events, s.circles, s.chapters, me]);

  const canAsk = query.trim().length >= 3;
  const total = rows.length + (canAsk ? 1 : 0);
  const askIndex = rows.length;

  const doAsk = async () => {
    setAsking(true); setAsk(null);
    try {
      const res = await fetch("/api/concierge", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: query.trim() }) });
      if (!res.ok) throw new Error(String(res.status));
      setAsk((await res.json()) as ConciergeAnswer);
    } catch {
      setAsk({ source: "local", answer: "I could not reach the concierge. These are the closest matches.", picks: rank(query).slice(0, 3).map((r) => ({ href: r.item.href, title: r.item.title, reason: r.item.blurb })) });
    } finally { setAsking(false); }
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % Math.max(1, total)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + Math.max(1, total)) % Math.max(1, total)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (canAsk && active === askIndex) void doAsk();
      else rows[active]?.run();
    }
  };

  const close = () => { setQuery(""); setAsk(null); setActive(0); onClose(); };
  const icon = (k: Row["kind"]) => (k === "Action" ? <Flame size={14} /> : k === "Page" ? <ArrowRight size={14} /> : <Sparkles size={14} />);

  return (
    <dialog ref={dlg} onClose={close} onClick={(e) => { if (e.target === dlg.current) close(); }} aria-label="Search and ask InteractUp" className="m-auto mt-[12vh] w-[min(92vw,640px)] rounded-2xl border border-line bg-surface/95 p-0 text-fg shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
      <div className="flex items-center gap-3 border-b border-line px-4 py-3">
        <Search size={18} className="text-muted" aria-hidden />
        <input ref={input} value={query} onChange={(e) => { setQuery(e.target.value); setActive(0); setAsk(null); }} onKeyDown={onKey} role="combobox" aria-expanded aria-controls="palette-list" aria-activedescendant={`pal-${active}`} aria-label="Search or ask" placeholder="Search, or ask anything: “a circle for stage fear”" className="w-full bg-transparent text-base outline-none placeholder:text-muted" />
        <kbd className="hidden rounded border border-line px-1.5 py-0.5 text-xs text-muted sm:block">Esc</kbd>
      </div>
      <ul id="palette-list" role="listbox" className="max-h-[50vh] overflow-auto p-2">
        {rows.map((r, i) => (
          <li key={r.key} id={`pal-${i}`} role="option" aria-selected={i === active}>
            <button onMouseEnter={() => setActive(i)} onClick={r.run} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${i === active ? "bg-surface-2" : ""}`}>
              <span className="text-accent-2">{icon(r.kind)}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{r.title}</span><span className="block truncate text-xs text-muted">{r.sub}</span></span>
              <span className="chip">{r.kind}</span>
              {i === active && <CornerDownLeft size={14} className="text-muted" aria-hidden />}
            </button>
          </li>
        ))}
        {rows.length === 0 && !canAsk && <li className="px-3 py-6 text-center text-sm text-muted">Type to search. Try “speak”, “sponsor” or “start a chapter”.</li>}
        {canAsk && (
          <li id={`pal-${askIndex}`} role="option" aria-selected={active === askIndex}>
            <button onMouseEnter={() => setActive(askIndex)} onClick={() => void doAsk()} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left ${active === askIndex ? "bg-surface-2" : ""}`}>
              <MessageCircle size={14} className="text-accent-3" aria-hidden />
              <span className="flex-1 text-sm font-medium">Ask InteractUp: “{query.trim()}”</span>
              {active === askIndex && <CornerDownLeft size={14} className="text-muted" aria-hidden />}
            </button>
          </li>
        )}
      </ul>
      <div aria-live="polite">
        {asking && <p className="border-t border-line px-4 py-4 text-sm text-muted">Thinking…</p>}
        {ask && (
          <div className="border-t border-line px-4 py-4">
            <p className="flex items-start gap-2 text-sm"><UserRound size={14} className="mt-0.5 shrink-0 text-accent-2" aria-hidden />{ask.answer}<span className="chip ml-auto shrink-0">{ask.source === "ai" ? "Claude" : "Built-in"}</span></p>
            <ul className="mt-3 grid gap-2">
              {ask.picks.map((p) => (
                <li key={p.href}><button onClick={() => go(p.href)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 text-left hover:border-accent"><span><span className="block text-sm font-medium">{p.title}</span><span className="block text-xs text-muted">{p.reason}</span></span><ArrowRight size={14} aria-hidden /></button></li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="hidden border-t border-line px-4 py-2 text-xs text-muted sm:flex sm:gap-4"><span>↑↓ to move</span><span>↵ to open</span><span>Esc to close</span><span className="ml-auto">Answers use Claude when a key is set</span></p>
    </dialog>
  );
}
