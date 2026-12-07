// Supabase sync for the store. pull() reads every shared table into State fields; pushChanges() writes only the rows an action changed.
// Column names equal the TypeScript field names (see supabase/schema.sql), so rows map 1:1 with no translation table.
// Callers: src/lib/store.ts only. Security is enforced by row-level security and triggers in the database, not here.
import type { State } from "./store";
import { getSupabase } from "./supabase";

type Row = Record<string, unknown>;

interface Spec {
  table: string;
  field: keyof State;
  key: string[]; // primary key columns
  upsert?: boolean; // rows can be re-created after cancelling, so write with upsert
  dropNull?: boolean; // optional TypeScript fields: turn database nulls into "absent"
  omit?: string[]; // database-only columns that are not part of the app type
}

// Order matters: parents before children, so inserts satisfy foreign keys.
export const SPECS: Spec[] = [
  { table: "chapters", field: "chapters", key: ["id"] },
  { table: "profiles", field: "profiles", key: ["id"], omit: ["auth_id", "created_at"] },
  { table: "events", field: "events", key: ["id"] },
  { table: "registrations", field: "registrations", key: ["event_id", "member_id"], upsert: true },
  { table: "circles", field: "circles", key: ["id"] },
  { table: "partners", field: "partners", key: ["id"], dropNull: true },
  { table: "announcements", field: "announcements", key: ["id"] },
  { table: "applications", field: "applications", key: ["id"] },
  { table: "speaks", field: "speaks", key: ["code"] },
  { table: "team", field: "team", key: ["member_id"] },
  { table: "tasks", field: "tasks", key: ["id"] },
  { table: "invites", field: "invites", key: ["id"] },
  { table: "ratings", field: "ratings", key: ["id"] },
  { table: "demerits", field: "demerits", key: ["id"] },
  { table: "logs", field: "logs", key: ["id"] },
  { table: "vault", field: "vault", key: ["id"] },
];

const TIME_FIELDS = new Set(["starts_at", "at", "joined", "created_at"]);

function fromRow(spec: Spec, row: Row): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(row)) {
    if (spec.omit?.includes(k)) continue;
    if (v === null && spec.dropNull) continue;
    out[k] = TIME_FIELDS.has(k) && typeof v === "string" ? new Date(v).toISOString() : v;
  }
  return out;
}

export interface PullResult {
  data: Partial<State>;
  authIds: Record<string, string>; // profile id -> auth user id
}

export async function pull(): Promise<PullResult | { error: string }> {
  const sb = getSupabase();
  if (!sb) return { error: "Supabase is not configured." };
  const [tables, settings] = await Promise.all([
    Promise.all(SPECS.map((s) => sb.from(s.table).select("*"))),
    sb.from("settings").select("*"),
  ]);
  const failed = tables.find((t) => t.error) ?? settings;
  if (failed.error) return { error: failed.error.message };

  const data: Record<string, unknown> = {};
  const authIds: Record<string, string> = {};
  SPECS.forEach((spec, i) => {
    const rows = (tables[i].data ?? []) as Row[];
    if (spec.table === "profiles") for (const r of rows) if (typeof r.auth_id === "string") authIds[r.id as string] = r.auth_id;
    data[spec.field] = rows.map((r) => fromRow(spec, r));
  });
  const vaultMin = ((settings.data ?? []) as { key: string; value: unknown }[]).find((r) => r.key === "vault_min")?.value;
  if (typeof vaultMin === "number") data.vaultMin = vaultMin;
  return { data: data as Partial<State>, authIds };
}

const canon = (r: Row) => JSON.stringify(r, Object.keys(r).sort());
const keyOf = (spec: Spec, r: Row) => spec.key.map((k) => String(r[k])).join("|");

function toRow(spec: Spec, item: Row, ctx: PushContext): Row {
  const r: Row = {};
  for (const [k, v] of Object.entries(item)) if (v !== undefined) r[k] = v;
  // A brand-new account links its profile to the signed-in auth user.
  if (spec.table === "profiles" && ctx.authUid && r.id === ctx.profileId) r.auth_id = ctx.authUid;
  return r;
}

export interface PushContext {
  authUid: string | null;
  profileId: string | null;
}

/** Writes the rows that differ between prev and next. Returns an error message, or null on success. Never deletes. */
export async function pushChanges(prev: State, next: State, ctx: PushContext): Promise<string | null> {
  const sb = getSupabase();
  if (!sb) return "Supabase is not configured.";

  for (const spec of SPECS) {
    const before = new Map<string, string>();
    for (const r of prev[spec.field] as unknown as Row[]) before.set(keyOf(spec, r), canon(r));
    const seen = new Map<string, Row>(); // later rows win when a key repeats (cancel then re-register)
    for (const r of next[spec.field] as unknown as Row[]) seen.set(keyOf(spec, r), r);

    const added: Row[] = [];
    const changed: Row[] = [];
    for (const [k, r] of seen) {
      const was = before.get(k);
      if (was === undefined) added.push(toRow(spec, r, ctx));
      else if (was !== canon(r)) changed.push(toRow(spec, r, ctx));
    }

    if (added.length) {
      const q = spec.upsert
        ? sb.from(spec.table).upsert(added, { onConflict: spec.key.join(",") })
        : sb.from(spec.table).insert(added);
      const { error } = await q;
      if (error) return `${spec.table}: ${error.message}`;
    }
    for (const row of changed) {
      const keyMatch: Row = {};
      for (const k of spec.key) keyMatch[k] = row[k];
      const patch: Row = {};
      for (const [k, v] of Object.entries(row)) if (!spec.key.includes(k)) patch[k] = v;
      const { error } = await sb.from(spec.table).update(patch).match(keyMatch);
      if (error) return `${spec.table}: ${error.message}`;
    }
  }

  if (prev.vaultMin !== next.vaultMin) {
    const { error } = await sb.from("settings").upsert({ key: "vault_min", value: next.vaultMin });
    if (error) return `settings: ${error.message}`;
  }
  return null;
}
