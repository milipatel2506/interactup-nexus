"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Flame, LogOut, Menu, Moon, Search, Sun, X } from "lucide-react";
import { actions, selectMe, useStore, useSyncStatus, type SyncStatus } from "@/lib/store";
import { levelFor } from "@/lib/engine";
import { PointerGlow, ScrollProgress } from "@/components/motion";
import { CommandPalette } from "@/components/CommandPalette";
import { SoundLayer, SoundToggle } from "@/components/SoundLayer";
import { ShaderBackdrop } from "@/components/ShaderBackdrop";
import { LiquidLogo } from "@/components/LiquidLogo";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/atlas", label: "Atlas" },
  { href: "/events", label: "Events" },
  { href: "/coach", label: "Speak Booth" },
  { href: "/streak", label: "Streak Arena" },
  { href: "/circles", label: "Circles" },
  { href: "/partners", label: "Partners" },
];

const SYNC_LABEL: Record<SyncStatus, string> = {
  live: "Live shared database connected",
  connecting: "Connecting to the shared database…",
  off: "Demo mode · changes stay in this browser",
  empty: "Database connected but not seeded yet · demo mode",
  error: "Shared database unreachable · demo mode",
};
const SYNC_DOT: Record<SyncStatus, string> = {
  live: "bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]", connecting: "bg-amber-400", off: "bg-slate-400", empty: "bg-amber-400", error: "bg-rose-400",
};

// Secondary pages: shown in the footer and mobile menu to keep the header calm.
const MORE = [
  { href: "/studio", label: "Sponsor Studio" },
  { href: "/launch", label: "Launch Kit" },
  { href: "/chapters", label: "Chapters" },
  { href: "/impact", label: "Impact" },
  { href: "/apply", label: "Apply" },
  { href: "/startup", label: "Co-founders" },
  { href: "/gallery", label: "Gallery" },
  { href: "/committee", label: "Committee" },
  { href: "/updates", label: "Updates" },
];

// Reads the pathname, so it lives behind its own Suspense boundary and the rest of the page still prerenders.
function DesktopNav({ isAdmin, isTeam }: { isAdmin: boolean; isTeam: boolean }) {
  const path = usePathname();
  const isOn = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const cls = (on: boolean) => `whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition ${on ? "bg-surface-2 text-fg" : "text-muted hover:text-fg"}`;
  return (
    <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
      {NAV.map((n) => (
        <Link key={n.href} href={n.href} aria-current={isOn(n.href) ? "page" : undefined} className={cls(isOn(n.href))}>{n.label}</Link>
      ))}
      {isTeam && <Link href="/team" aria-current={path.startsWith("/team") ? "page" : undefined} className={cls(path.startsWith("/team"))}>Team</Link>}
      {isAdmin && <Link href="/admin" aria-current={path.startsWith("/admin") ? "page" : undefined} className={cls(path.startsWith("/admin"))}>Admin</Link>}
    </nav>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const s = useStore();
  const sync = useSyncStatus();
  const me = selectMe(s);
  const [open, setOpen] = useState(false);
  const [palette, setPalette] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // Theme lives on <html data-theme>; an inline script in layout restores it before first paint.
  const toggleTheme = () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("iu-theme", next);
  };

  return (
    <>
      <ScrollProgress />
      <CommandPalette open={palette} onClose={() => setPalette(false)} />
      <PointerGlow />
      <SoundLayer />
      <Suspense fallback={null}><ShaderBackdrop /></Suspense>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-[100] focus:top-2 focus:left-2 btn btn-primary">Skip to content</a>
      <header className="print:hidden sticky top-3 z-50 mx-auto mt-3 w-[min(96%,1240px)]">
        <div className="glass-bar flex items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-4">
          <Link href="/" aria-label="InteractUp home" className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <LiquidLogo size={34} />
            <span className="chrome-text">InteractUp</span>
          </Link>
          <Suspense fallback={<nav aria-label="Primary" className="hidden md:block" />}>
            <DesktopNav isAdmin={me?.role === "admin"} isTeam={!!me && s.team.some((t) => t.member_id === me.id)} />
          </Suspense>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button className="btn hidden !py-2 sm:inline-flex" aria-label="Search or ask (Ctrl K)" onClick={() => setPalette(true)}>
              <Search size={16} />
            </button>
            <span className="hidden sm:inline-flex"><SoundToggle /></span>
            <button className="btn !p-2" aria-label="Toggle theme" onClick={toggleTheme}>
              <Sun size={16} className="hidden [[data-theme=dark]_&]:block" />
              <Moon size={16} className="block [[data-theme=dark]_&]:hidden" />
            </button>
            {me ? (
              <>
                <Link href="/passport" className="btn !py-1.5">
                  <Flame size={14} className="text-warn" /> {me.streak}
                  <span className="hidden sm:inline">· Lv {levelFor(me.xp).level}</span>
                </Link>
                <button className="btn hidden !p-2 md:inline-flex" aria-label="Sign out" title="Sign out" onClick={() => actions.signOut()}><LogOut size={16} /></button>
              </>
            ) : (
              <Link href="/signin" className="btn btn-primary !px-3 !py-1.5"><span className="sm:hidden">Sign in</span><span className="hidden sm:inline">Join / Sign in</span></Link>
            )}
            <button className="btn !p-2 md:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
              {open ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>
        {open && (
          <nav aria-label="Mobile" onClick={() => setOpen(false)} className="glass-bar mobile-menu mt-2 grid max-h-[calc(100dvh-96px)] gap-0.5 overflow-y-auto px-3 py-3 md:hidden">
            <button className="rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-2" onClick={() => setPalette(true)}>Search or ask…</button>
            {[...NAV, ...MORE].map((n) => <Link key={n.href} href={n.href} className="rounded-lg px-3 py-2 text-sm hover:bg-surface-2">{n.label}</Link>)}
            {me && <Link href="/passport" className="rounded-lg px-3 py-2 text-sm hover:bg-surface-2">My Passport</Link>}
            {me && s.team.some((t) => t.member_id === me.id) && <Link href="/team" className="rounded-lg px-3 py-2 text-sm hover:bg-surface-2">Team portal</Link>}
            {me?.role === "admin" && <Link href="/admin" className="rounded-lg px-3 py-2 text-sm hover:bg-surface-2">Admin</Link>}
            {me && <button className="rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-2" onClick={() => actions.signOut()}>Sign out</button>}
            <div className="flex items-center justify-between rounded-lg px-3 py-1 text-sm sm:hidden" onClick={(e) => e.stopPropagation()}><span className="text-muted">Interface sounds</span><SoundToggle /></div>
          </nav>
        )}
      </header>
      <main id="main" className="flex-1">{children}</main>
      <footer className="mt-24 border-t border-line print:hidden">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 text-sm text-muted md:grid-cols-3">
          <div>
            <p className="text-base font-bold text-fg">InteractUp</p>
            <p className="mt-2">A national youth community for speaking, leadership, wellness and building together.</p>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {[...NAV, ...MORE].map((n) => <Link key={n.href} href={n.href} className="hover:text-fg">{n.label}</Link>)}
          </div>
          <div>
            <p>Data shown in this build is demonstration data unless labelled “reported by InteractUp”.</p>
            <p className="mt-3 flex items-center gap-2 text-xs" role="status">
              <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${SYNC_DOT[sync]}`} />
              {SYNC_LABEL[sync]}
            </p>
            {sync !== "live" && <button className="mt-3 underline hover:text-fg" onClick={() => actions.resetDemo()}>Reset demo data</button>}
          </div>
        </div>
      </footer>
    </>
  );
}
