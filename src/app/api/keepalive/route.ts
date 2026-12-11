// Daily keep-alive. Free Supabase projects pause after 7 days without traffic; a scheduled call (vercel.json) keeps the database awake
// so judges always see the live data. Reads one public row and writes nothing.
import { connection } from "next/server";

export async function GET() {
  await connection(); // opt out of build-time prerendering: this must run on every request
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return Response.json({ ok: false, reason: "database not configured" });
  try {
    const res = await fetch(`${url}/rest/v1/settings?select=key&limit=1`, { headers: { apikey: key }, cache: "no-store" });
    return Response.json({ ok: res.ok, status: res.status, at: new Date().toISOString() });
  } catch {
    return Response.json({ ok: false, reason: "database unreachable" });
  }
}
