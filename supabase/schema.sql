-- InteractUp OS schema. Run in Supabase SQL editor.
create extension if not exists "pgcrypto";

create type user_role as enum ('member','chapter_lead','partner','admin');
create type event_kind as enum ('debate','workshop','challenge','summit','circle','webinar');
create type reg_status as enum ('registered','attended','cancelled');
create type partner_tier as enum ('community','silver','gold','platinum');

create table chapters (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  college text not null,
  city text not null,
  state text not null,
  lead_id uuid,
  status text not null default 'active' check (status in ('pending','active')),
  created_at timestamptz default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  handle text unique not null,
  role user_role not null default 'member',
  chapter_id uuid references chapters(id),
  headline text,
  city text,
  interests text[] default '{}',
  goals text[] default '{}',
  xp int not null default 0,
  streak int not null default 0,
  best_streak int not null default 0,
  last_checkin date,
  created_at timestamptz default now()
);

create table badges (
  id text primary key,
  name text not null,
  description text not null,
  icon text not null,
  xp_required int
);

create table member_badges (
  member_id uuid references profiles(id) on delete cascade,
  badge_id text references badges(id),
  earned_at timestamptz default now(),
  primary key (member_id, badge_id)
);

create table events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  kind event_kind not null,
  description text not null,
  starts_at timestamptz not null,
  mode text not null default 'online' check (mode in ('online','in_person','hybrid')),
  venue text,
  capacity int,
  xp_reward int not null default 50,
  host_id uuid references profiles(id),
  chapter_id uuid references chapters(id),
  sponsor_id uuid,
  created_at timestamptz default now()
);

create table registrations (
  event_id uuid references events(id) on delete cascade,
  member_id uuid references profiles(id) on delete cascade,
  status reg_status not null default 'registered',
  certificate_code text unique,
  created_at timestamptz default now(),
  primary key (event_id, member_id)
);

create table circles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  theme text not null,
  description text,
  max_size int not null default 12,
  created_at timestamptz default now()
);

create table circle_members (
  circle_id uuid references circles(id) on delete cascade,
  member_id uuid references profiles(id) on delete cascade,
  joined_at timestamptz default now(),
  primary key (circle_id, member_id)
);

create table partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text not null,
  tier partner_tier not null default 'community',
  contact_name text,
  contact_email text,
  message text,
  status text not null default 'lead' check (status in ('lead','active','closed')),
  created_at timestamptz default now()
);

create table partner_perks (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid references partners(id) on delete cascade,
  title text not null,
  description text
);

create table announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  pinned boolean default false,
  created_at timestamptz default now()
);

create table checkins (
  member_id uuid references profiles(id) on delete cascade,
  day date not null,
  primary key (member_id, day)
);

-- Row level security
alter table profiles enable row level security;
alter table registrations enable row level security;
alter table circle_members enable row level security;
alter table checkins enable row level security;
alter table member_badges enable row level security;
alter table partners enable row level security;
alter table events enable row level security;
alter table chapters enable row level security;
alter table circles enable row level security;
alter table announcements enable row level security;
alter table badges enable row level security;
alter table partner_perks enable row level security;

create or replace function is_admin() returns boolean
language sql stable security definer as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- Public read of community content
create policy "public read events" on events for select using (true);
create policy "public read chapters" on chapters for select using (true);
create policy "public read circles" on circles for select using (true);
create policy "public read announcements" on announcements for select using (true);
create policy "public read badges" on badges for select using (true);
create policy "public read perks" on partner_perks for select using (true);
create policy "public read profiles" on profiles for select using (true);
create policy "public read member badges" on member_badges for select using (true);

-- Own-data writes
create policy "own profile insert" on profiles for insert with check (auth.uid() = id and role = 'member');
create policy "own profile update" on profiles for update using (auth.uid() = id)
  with check (auth.uid() = id and role = (select role from profiles where id = auth.uid()));
create policy "own registrations" on registrations for all using (auth.uid() = member_id) with check (auth.uid() = member_id);
create policy "own circle membership" on circle_members for all using (auth.uid() = member_id) with check (auth.uid() = member_id);
create policy "own checkins" on checkins for all using (auth.uid() = member_id) with check (auth.uid() = member_id);

-- Partner enquiries: anyone may submit a lead; only admins read/manage
create policy "anyone submits lead" on partners for insert with check (status = 'lead');
create policy "admin manages partners" on partners for all using (is_admin()) with check (is_admin());

-- Admin full control of content
create policy "admin events" on events for all using (is_admin()) with check (is_admin());
create policy "admin announcements" on announcements for all using (is_admin()) with check (is_admin());
create policy "admin chapters" on chapters for all using (is_admin()) with check (is_admin());
create policy "admin circles" on circles for all using (is_admin()) with check (is_admin());
create policy "anyone applies chapter" on chapters for insert with check (status = 'pending');

-- Aggregate impact stats (safe to expose)
create or replace view impact_stats as
select
  (select count(*) from profiles) as members,
  (select count(*) from chapters where status = 'active') as chapters,
  (select count(*) from events) as events,
  (select count(*) from registrations where status = 'attended') as attendances;
