// Shared domain types. Mirrors supabase/schema.sql (callers: src/lib/repo/*, all app routes).

export type Role = "member" | "chapter_lead" | "partner" | "admin";
export type EventKind = "debate" | "workshop" | "challenge" | "summit" | "circle" | "webinar";
export type EventMode = "online" | "in_person" | "hybrid";
export type PartnerTier = "community" | "silver" | "gold" | "platinum";

export interface Chapter {
  id: string;
  name: string;
  college: string;
  city: string;
  state: string;
  status: "pending" | "active";
}

export interface Profile {
  id: string;
  full_name: string;
  handle: string;
  role: Role;
  chapter_id: string | null;
  headline: string;
  city: string;
  interests: string[];
  goals: string[];
  xp: number;
  streak: number;
  best_streak: number;
  last_checkin: string | null; // YYYY-MM-DD
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  xp_required: number | null;
}

export interface EventItem {
  id: string;
  title: string;
  kind: EventKind;
  description: string;
  starts_at: string; // ISO 8601
  mode: EventMode;
  venue: string | null;
  capacity: number | null;
  xp_reward: number;
  chapter_id: string | null;
  sponsor_id: string | null;
}

export interface Registration {
  event_id: string;
  member_id: string;
  status: "registered" | "attended" | "cancelled";
  certificate_code: string | null;
}

export interface Circle {
  id: string;
  name: string;
  theme: string;
  description: string;
  max_size: number;
  member_ids: string[];
}

export interface Partner {
  id: string;
  name: string;
  industry: string;
  tier: PartnerTier;
  contact_name?: string;
  contact_email?: string;
  message?: string;
  status: "lead" | "active" | "closed";
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  created_at: string;
}

export interface ImpactStats {
  members: number;
  chapters: number;
  events: number;
  attendances: number;
}

export interface MatchResult {
  circle: Circle;
  score: number; // 0-100
  reasons: string[];
}
