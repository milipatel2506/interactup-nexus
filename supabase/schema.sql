-- InteractUp database schema for Supabase (Postgres). Paste into SQL Editor and press Run. Safe to run again.
-- Column names match the TypeScript types in src/lib/types.ts, src/lib/team.ts and src/lib/store.ts,
-- so the app can read and write rows without any mapping layer. Ids are text so the demo seed ("m-2", "e-7") fits.

-- ---------------------------------------------------------------- clean up the old uuid-based design (only if it is present)
-- An earlier draft of this file used uuid ids. If it was run before, its tables would block this one, so they are removed.
-- Nothing happens when profiles.id is already text, so re-running this file never deletes real data.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'id' and data_type = 'uuid'
  ) then
    drop view if exists public.impact_stats;
    drop table if exists public.member_badges, public.badges, public.circle_members, public.partner_perks, public.checkins,
      public.registrations, public.circles, public.events, public.partners, public.announcements,
      public.profiles, public.chapters cascade;
    drop type if exists public.user_role, public.event_kind, public.reg_status, public.partner_tier cascade;
    drop function if exists public.is_admin() cascade;
  end if;
end $$;

-- ---------------------------------------------------------------- tables
create table if not exists public.chapters (
  id text primary key,
  name text not null,
  college text not null,
  city text not null,
  state text not null,
  status text not null default 'active' check (status in ('pending','active'))
);

create table if not exists public.profiles (
  id text primary key,
  auth_id uuid unique references auth.users(id) on delete set null,  -- null for seeded demo members
  full_name text not null,
  handle text unique not null,
  role text not null default 'member' check (role in ('member','chapter_lead','partner','admin')),
  chapter_id text references public.chapters(id) on delete set null,
  headline text not null default '',
  city text not null default '',
  interests text[] not null default '{}',
  goals text[] not null default '{}',
  xp int not null default 0 check (xp >= 0),
  streak int not null default 0 check (streak >= 0),
  best_streak int not null default 0 check (best_streak >= 0),
  last_checkin date,
  created_at timestamptz not null default now()
);

create table if not exists public.events (
  id text primary key,
  title text not null,
  kind text not null check (kind in ('debate','workshop','challenge','summit','circle','webinar')),
  description text not null,
  starts_at timestamptz not null,
  mode text not null default 'online' check (mode in ('online','in_person','hybrid')),
  venue text,
  capacity int check (capacity is null or capacity > 0),
  xp_reward int not null default 50 check (xp_reward >= 0),
  chapter_id text,
  sponsor_id text
);

create table if not exists public.registrations (
  event_id text not null references public.events(id) on delete cascade,
  member_id text not null references public.profiles(id) on delete cascade,
  status text not null default 'registered' check (status in ('registered','attended','cancelled')),
  certificate_code text unique,
  primary key (event_id, member_id)
);

create table if not exists public.circles (
  id text primary key,
  name text not null,
  theme text not null,
  description text not null default '',
  max_size int not null default 12 check (max_size > 0),
  member_ids text[] not null default '{}'
);

create table if not exists public.partners (
  id text primary key,
  name text not null,
  industry text not null,
  tier text not null default 'community' check (tier in ('community','silver','gold','platinum')),
  contact_name text,
  contact_email text,
  message text,
  status text not null default 'lead' check (status in ('lead','active','closed'))
);

create table if not exists public.announcements (
  id text primary key,
  title text not null,
  body text not null,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.applications (
  id text primary key,
  kind text not null,
  name text not null,
  email text not null,
  city text not null default '',
  message text not null default '',
  status text not null default 'new' check (status in ('new','reviewed')),
  at timestamptz not null default now()
);

create table if not exists public.speaks (
  code text primary key,
  member_id text not null references public.profiles(id) on delete cascade,
  topic text not null,
  level text not null,
  fluency int not null,
  relevance int not null,
  at timestamptz not null default now()
);

-- Team portal
create table if not exists public.team (
  member_id text primary key references public.profiles(id) on delete cascade,
  title text not null,
  tenure text not null,
  joined timestamptz not null default now()
);

create table if not exists public.tasks (
  id text primary key,
  title text not null,
  detail text not null default '',
  points int not null check (points between 1 and 100),
  status text not null default 'open' check (status in ('open','claimed','submitted','done')),
  claimed_by text,
  team_ids text[] not null default '{}',
  note text not null default '',
  review text not null default ''
);

create table if not exists public.invites (
  id text primary key,
  task_id text not null references public.tasks(id) on delete cascade,
  "from" text not null,
  "to" text not null,
  status text not null default 'pending' check (status in ('pending','accepted','declined'))
);

create table if not exists public.ratings (
  id text primary key,
  "from" text not null,
  "to" text not null,
  stars int not null check (stars between 1 and 5),
  project text not null,
  note text not null default '',
  at timestamptz not null default now()
);

create table if not exists public.demerits (
  id text primary key,
  member_id text not null,
  points int not null check (points between 1 and 5),
  reason text not null,
  issued_by text not null,
  at timestamptz not null default now()
);

create table if not exists public.logs (
  id text primary key,
  member_id text not null,
  text text not null,
  at timestamptz not null default now()
);

create table if not exists public.vault (
  id text primary key,
  member_id text not null,
  kind text not null check (kind in ('offer','tenure','lor')),
  status text not null default 'requested' check (status in ('requested','issued')),
  code text unique,
  at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value jsonb not null
);

-- ---------------------------------------------------------------- helper functions (read the signed-in user's role)
create or replace function public.me_id() returns text
language sql stable security definer set search_path = public as $$
  select id from public.profiles where auth_id = auth.uid() limit 1
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where auth_id = auth.uid() and role = 'admin')
$$;

create or replace function public.is_team() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.team t join public.profiles p on p.id = t.member_id where p.auth_id = auth.uid())
$$;

-- ---------------------------------------------------------------- guard triggers (rules that row policies cannot express)
-- They only restrict API callers; the SQL editor (role postgres) is never blocked.
create or replace function public.guard_profiles() returns trigger
language plpgsql as $$
begin
  if tg_op = 'UPDATE' and current_user in ('anon','authenticated') and not public.is_admin() then
    new.id := old.id;
    new.role := old.role;           -- roles can never be self-assigned
    new.auth_id := old.auth_id;
    if new.xp > old.xp + 150 then raise exception 'xp change too large'; end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_profiles on public.profiles;
create trigger guard_profiles before update on public.profiles for each row execute function public.guard_profiles();

create or replace function public.guard_circles() returns trigger
language plpgsql as $$
declare me text := public.me_id();
begin
  if current_user in ('anon','authenticated') and not public.is_admin() then
    if (new.id, new.name, new.theme, new.description, new.max_size) is distinct from (old.id, old.name, old.theme, old.description, old.max_size) then
      raise exception 'circle details can only be changed by an admin';
    end if;
    if exists (
      select 1 from (
        (select x from unnest(new.member_ids) x except select x from unnest(old.member_ids) x)
        union all
        (select x from unnest(old.member_ids) x except select x from unnest(new.member_ids) x)
      ) d(x) where d.x is distinct from me
    ) then raise exception 'you can only change your own circle membership'; end if;
    if cardinality(new.member_ids) > new.max_size then raise exception 'this circle is full'; end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_circles on public.circles;
create trigger guard_circles before update on public.circles for each row execute function public.guard_circles();

create or replace function public.guard_registrations() returns trigger
language plpgsql as $$
declare cap int; taken int;
begin
  if new.status <> 'cancelled' and (tg_op = 'INSERT' or old.status = 'cancelled') then
    select capacity into cap from public.events where id = new.event_id;
    if cap is not null then
      select count(*) into taken from public.registrations where event_id = new.event_id and status <> 'cancelled' and member_id <> new.member_id;
      if taken >= cap then raise exception 'this event is full'; end if;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_registrations on public.registrations;
create trigger guard_registrations before insert or update on public.registrations for each row execute function public.guard_registrations();

create or replace function public.guard_tasks() returns trigger
language plpgsql as $$
declare me text := public.me_id();
begin
  if current_user in ('anon','authenticated') and not public.is_admin() then
    if (new.id, new.title, new.detail, new.points) is distinct from (old.id, old.title, old.detail, old.points) then
      raise exception 'only an admin can edit a task';
    end if;
    if new.status = 'done' and old.status <> 'done' then raise exception 'only an admin can approve a task'; end if;
    if new.claimed_by is not null and new.claimed_by is distinct from old.claimed_by and new.claimed_by <> me then
      raise exception 'you can only claim a task for yourself';
    end if;
    if exists (
      select 1 from (select x from unnest(new.team_ids) x except select x from unnest(old.team_ids) x) d(x)
      where d.x is distinct from me
    ) then raise exception 'you can only add yourself to a task team'; end if;
  end if;
  return new;
end $$;
drop trigger if exists guard_tasks on public.tasks;
create trigger guard_tasks before update on public.tasks for each row execute function public.guard_tasks();

-- ---------------------------------------------------------------- row level security
alter table public.chapters enable row level security;
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.registrations enable row level security;
alter table public.circles enable row level security;
alter table public.partners enable row level security;
alter table public.announcements enable row level security;
alter table public.applications enable row level security;
alter table public.speaks enable row level security;
alter table public.team enable row level security;
alter table public.tasks enable row level security;
alter table public.invites enable row level security;
alter table public.ratings enable row level security;
alter table public.demerits enable row level security;
alter table public.logs enable row level security;
alter table public.vault enable row level security;
alter table public.settings enable row level security;

-- start clean so this file can be re-run
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Public community content: anyone can read
create policy "read chapters" on public.chapters for select using (true);
create policy "read profiles" on public.profiles for select using (true);
create policy "read events" on public.events for select using (true);
create policy "read registrations" on public.registrations for select using (true);
create policy "read circles" on public.circles for select using (true);
create policy "read announcements" on public.announcements for select using (true);
create policy "read speaks" on public.speaks for select using (true);
create policy "read team" on public.team for select using (true);
create policy "read settings" on public.settings for select using (true);
create policy "read active partners" on public.partners for select using (status = 'active' or public.is_admin());

-- Admin runs the platform
create policy "admin chapters" on public.chapters for all using (public.is_admin()) with check (public.is_admin());
create policy "admin events" on public.events for all using (public.is_admin()) with check (public.is_admin());
create policy "admin circles" on public.circles for all using (public.is_admin()) with check (public.is_admin());
create policy "admin announcements" on public.announcements for all using (public.is_admin()) with check (public.is_admin());
create policy "admin partners" on public.partners for all using (public.is_admin()) with check (public.is_admin());
create policy "admin applications" on public.applications for all using (public.is_admin()) with check (public.is_admin());
create policy "admin team" on public.team for all using (public.is_admin()) with check (public.is_admin());
create policy "admin settings" on public.settings for all using (public.is_admin()) with check (public.is_admin());
create policy "admin profiles" on public.profiles for update using (public.is_admin()) with check (public.is_admin());
create policy "admin registrations" on public.registrations for all using (public.is_admin()) with check (public.is_admin());
create policy "admin tasks" on public.tasks for all using (public.is_admin()) with check (public.is_admin());
create policy "admin demerits" on public.demerits for all using (public.is_admin()) with check (public.is_admin());
create policy "admin vault" on public.vault for update using (public.is_admin()) with check (public.is_admin());

-- Anyone can submit (no account needed); only admins read them
create policy "submit chapter application" on public.chapters for insert with check (status = 'pending');
create policy "submit partner lead" on public.partners for insert with check (status = 'lead');
create policy "submit application" on public.applications for insert with check (status = 'new');

-- Members manage their own data
create policy "create own profile" on public.profiles for insert to authenticated
  with check (auth_id = auth.uid() and role = 'member' and xp <= 50);
create policy "update own profile" on public.profiles for update to authenticated
  using (auth_id = auth.uid()) with check (auth_id = auth.uid());
create policy "own registrations insert" on public.registrations for insert to authenticated
  with check (member_id = public.me_id() and status = 'registered' and certificate_code is null);
create policy "own registrations update" on public.registrations for update to authenticated
  using (member_id = public.me_id()) with check (member_id = public.me_id() and status in ('registered','cancelled') and certificate_code is null);
create policy "join or leave circles" on public.circles for update to authenticated using (true) with check (true);
create policy "record own speak" on public.speaks for insert to authenticated with check (member_id = public.me_id());

-- Team portal: only team members and admins
create policy "team read tasks" on public.tasks for select to authenticated using (public.is_team() or public.is_admin());
create policy "team update tasks" on public.tasks for update to authenticated using (public.is_team()) with check (public.is_team());
create policy "team read invites" on public.invites for select to authenticated using (public.is_team() or public.is_admin());
create policy "team send invites" on public.invites for insert to authenticated with check (public.is_team() and "from" = public.me_id());
create policy "team answer invites" on public.invites for update to authenticated using ("to" = public.me_id()) with check ("to" = public.me_id());
create policy "team read ratings" on public.ratings for select to authenticated using (public.is_team() or public.is_admin());
create policy "team give ratings" on public.ratings for insert to authenticated with check (public.is_team() and "from" = public.me_id());
create policy "team read demerits" on public.demerits for select to authenticated using (public.is_team() or public.is_admin());
create policy "team read logs" on public.logs for select to authenticated using (public.is_team() or public.is_admin());
create policy "team write own logs" on public.logs for insert to authenticated with check (public.is_team() and member_id = public.me_id());
create policy "read vault" on public.vault for select using (status = 'issued' or member_id = public.me_id() or public.is_admin());
create policy "request own vault doc" on public.vault for insert to authenticated
  with check (public.is_team() and member_id = public.me_id() and status = 'requested' and code is null);

-- ---------------------------------------------------------------- privileges (row policies still apply on top)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
