// Supabase browser client. Returns null when the two public env vars are missing, so the app falls back to demo mode.
// Callers: src/lib/sync.ts, src/lib/store.ts, src/app/signin/page.tsx. The key is the public (publishable/anon) key; row-level security protects the data.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  if (!supabaseConfigured || typeof window === "undefined") return null;
  client ??= createClient(url as string, key as string, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "interactup-auth" },
  });
  return client;
}
