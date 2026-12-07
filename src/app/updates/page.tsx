"use client";
import { Pin } from "lucide-react";
import { useStore } from "@/lib/store";
import { Hero3D } from "@/components/Hero3D";

export default function UpdatesPage() {
  const s = useStore();
  const list = [...s.announcements].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.created_at.localeCompare(a.created_at));
  return (
    <div className="relative mx-auto max-w-3xl px-4 py-12">
      <Hero3D variant="bubble" tint="#ff6a1a" tint2="#ffd9b8" />
      <h1 className="text-3xl font-bold">Updates</h1>
      <p className="mt-2 text-muted">News and announcements from the InteractUp team.</p>
      <ul className="mt-6 grid gap-4">
        {list.map((a) => (
          <li key={a.id} className="card p-5">
            <p className="flex items-center gap-2 font-semibold">{a.pinned && <Pin size={14} className="text-warn" aria-label="Pinned" />}{a.title}</p>
            <p className="mt-1 text-sm text-muted">{a.body}</p>
            <p className="mt-2 text-xs text-muted">{new Date(a.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</p>
          </li>
        ))}
        {list.length === 0 && <li className="text-sm text-muted">Nothing yet.</li>}
      </ul>
    </div>
  );
}
