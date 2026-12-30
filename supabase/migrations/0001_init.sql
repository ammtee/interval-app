-- Interval: a list shared by two people, viewed by friends through a link.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create type public.title_kind   as enum ('movie', 'series', 'game', 'unsorted');
create type public.title_region as enum ('hollywood', 'bollywood', 'anime', 'international');
create type public.title_status as enum ('want', 'finished');
create type public.member_role  as enum ('owner', 'editor');

-- The only people who may sign up. Their addresses are typed in the dashboard, never kept in Git.
-- An owner gets a list on first sign-in. An editor joins one through an invite.
create table public.allowed_people (
  email text primary key check (email = lower(btrim(email))),
  role  public.member_role not null default 'editor'
);

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  partner_label text not null default 'Them' check (char_length(partner_label) between 1 and 20), -- 'Her', 'Him' or a name, chosen by each person
  partner_pronoun text not null default 'they' check (partner_pronoun in ('she', 'he', 'they')), -- for "She wants this"
  created_at   timestamptz not null default now()
);

create table public.lists (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 80),
  public_slug text unique check (public_slug ~ '^[A-Za-z0-9_-]{16,64}$'), -- null = not shared
  created_at  timestamptz not null default now()
);

create unique index lists_one_each on public.lists (owner_id); -- two tabs opening at once still make one list

create table public.list_members (
  list_id    uuid not null references public.lists (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       public.member_role not null default 'editor',
  created_at timestamptz not null default now(),
  primary key (list_id, user_id)
);
create unique index list_members_one_list on public.list_members (user_id); -- one list per person

create table public.invites (
  id          uuid primary key default gen_random_uuid(),
  list_id     uuid not null references public.lists (id) on delete cascade,
  token       uuid not null unique default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '7 days',
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz
);
create index invites_list_idx on public.invites (list_id);

create table public.titles (
  id            uuid primary key default gen_random_uuid(),
  list_id       uuid not null references public.lists (id) on delete cascade,
  kind          public.title_kind not null,
  region        public.title_region,
  genre         text not null check (char_length(genre) between 1 and 40),
  title         text not null check (char_length(title) between 1 and 200),
  release_year  smallint check (release_year between 1880 and 2200),
  release_date  date,
  release_label text check (char_length(release_label) <= 40), -- e.g. 'April 2027' or 'TBA'
  status        public.title_status not null default 'want',
  finished_at   timestamptz,
  tmdb_type     text check (tmdb_type in ('movie', 'tv')),
  tmdb_id       integer,
  igdb_id       integer,
  imdb_id       text check (imdb_id ~ '^tt[0-9]{5,12}$'),
  imdb_rating   numeric(3,1) check (imdb_rating between 0 and 10), -- members only, see docs/ARCHITECTURE.md
  imdb_votes    integer,
  tmdb_rating   numeric(3,1) check (tmdb_rating between 0 and 10),
  moods         text[] not null default '{}' check (moods <@ array['Funny','Cosy','Romantic','Tense','Scary','Epic','Thoughtful'] and cardinality(moods) <= 3),
  moods_suggested boolean not null default true,                    -- until someone confirms or changes them
  platforms     text[] not null default '{}',                       -- games: shown in place of length
  season_episodes smallint[] not null default '{}',                 -- episodes in each season, in order
  poster_url    text,
  backdrop_url  text,
  tint          text check (tint ~ '^#[0-9A-Fa-f]{6}$'),            -- the dark colour taken from the artwork
  overview      text,
  trailer_key   text,
  runtime_min   smallint,
  note          text check (char_length(note) <= 500), -- private to members
  check_note    text,                                  -- a guess the owner should confirm
  added_by      uuid default auth.uid() references auth.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  deleted_at    timestamptz,
  check ((tmdb_id is null) = (tmdb_type is null)),
  check (region is null or kind in ('movie', 'series'))
);
create index titles_browse_idx on public.titles (list_id, status, kind, region, genre) where deleted_at is null;
create unique index titles_tmdb_once on public.titles (list_id, tmdb_type, tmdb_id) where tmdb_id is not null and deleted_at is null;
create unique index titles_igdb_once on public.titles (list_id, igdb_id) where igdb_id is not null and deleted_at is null;

-- Membership checks. Security definer avoids policies calling themselves.
create function private.is_member(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.list_members m
                 where m.list_id = target and m.user_id = (select auth.uid()));
$$;
create function private.is_owner(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.lists l
                 where l.id = target and l.owner_id = (select auth.uid()));
$$;
create function private.shares_list(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.list_members a join public.list_members b using (list_id)
                 where a.user_id = (select auth.uid()) and b.user_id = other);
$$;

-- Who wants what (the two bars), and how far each person has watched.
create table public.wants (
  title_id   uuid not null references public.titles (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (title_id, user_id)
);
create table public.progress (
  title_id   uuid not null references public.titles (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  season     smallint not null check (season between 1 and 200),
  episode    smallint not null check (episode between 0 and 2000), -- last episode watched, 0 = none
  updated_at timestamptz not null default now(),
  primary key (title_id, user_id, season)
);

-- Watch together: one open session per list. The clock is worked out from the server's time.
create table public.watch_sessions (
  id          uuid primary key default gen_random_uuid(),
  list_id     uuid not null references public.lists (id) on delete cascade,
  title_id    uuid not null references public.titles (id) on delete cascade,
  host_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mode        text not null default 'own' check (mode in ('own', 'stream')),
  state       text not null default 'lobby' check (state in ('lobby', 'playing', 'paused', 'ended')),
  position_ms integer not null default 0 check (position_ms >= 0), -- where the film was at the last change
  starts_at   timestamptz,                                         -- while playing: when position_ms began counting
  created_at  timestamptz not null default now()
);
create unique index one_open_session on public.watch_sessions (list_id) where state <> 'ended';

-- Swipe night. A person can read only their own answers.
create table public.swipe_rounds (
  id         uuid primary key default gen_random_uuid(),
  list_id    uuid not null references public.lists (id) on delete cascade,
  title_ids  uuid[] not null check (cardinality(title_ids) between 2 and 40),
  created_at timestamptz not null default now()
);
create index swipe_rounds_list_idx on public.swipe_rounds (list_id, created_at desc);
create table public.swipe_votes (
  round_id uuid not null references public.swipe_rounds (id) on delete cascade,
  title_id uuid not null references public.titles (id) on delete cascade,
  user_id  uuid not null references auth.users (id) on delete cascade,
  yes      boolean not null,
  primary key (round_id, title_id, user_id)
);

-- Release reminders
create table public.push_subscriptions (
  endpoint   text primary key check (endpoint like 'https://%'),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
create table public.reminders_sent (
  title_id uuid not null references public.titles (id) on delete cascade,
  user_id  uuid not null references auth.users (id) on delete cascade,
  sent_at  timestamptz not null default now(),
  primary key (title_id, user_id)
);

create function private.title_list(target uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select t.list_id from public.titles t where t.id = target;
$$;

-- Triggers
create function private.on_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end $$;
create trigger new_user after insert on auth.users
  for each row execute function private.on_new_user();

create function private.on_new_list() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.list_members (list_id, user_id, role) values (new.id, new.owner_id, 'owner');
  return new;
end $$;
create trigger new_list after insert on public.lists
  for each row execute function private.on_new_list();

create function private.on_title_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  new.list_id    := old.list_id;   -- a title never moves between lists
  new.added_by   := old.added_by;
  if new.status = 'finished' and old.status <> 'finished' then new.finished_at := now();
  elsif new.status = 'want' then new.finished_at := null;
  end if;
  return new;
end $$;
create trigger title_change before update on public.titles
  for each row execute function private.on_title_change();

-- Supabase calls this before it creates an account. Turn it on under Authentication, Hooks.
create function public.only_allowed_people(event jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
begin
  if exists (select 1 from public.allowed_people p where p.email = lower(event -> 'user' ->> 'email')) then
    return '{}'::jsonb;
  end if;
  return jsonb_build_object('error', jsonb_build_object('http_code', 403, 'message', 'This list is private.'));
end $$;

-- The list of the person signed in. An owner's first visit creates it. Null means they still need an invite.
create function public.open_list() returns uuid
language plpgsql security definer set search_path = '' as $$
declare mine uuid; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  select m.list_id into mine from public.list_members m where m.user_id = me;
  if mine is not null then return mine; end if;
  if not exists (select 1 from auth.users u join public.allowed_people p on p.email = lower(u.email)
                 where u.id = me and p.role = 'owner') then return null; end if;
  insert into public.lists (owner_id, name) values (me, 'Our list') on conflict (owner_id) do nothing;
  select m.list_id into mine from public.list_members m where m.user_id = me;
  return mine;
end $$;

-- Access rules
alter table public.allowed_people enable row level security;
alter table public.profiles     enable row level security;
alter table public.lists        enable row level security;
alter table public.list_members enable row level security;
alter table public.invites      enable row level security;
alter table public.titles       enable row level security;
alter table public.wants              enable row level security;
alter table public.progress           enable row level security;
alter table public.watch_sessions     enable row level security;
alter table public.swipe_rounds       enable row level security;
alter table public.swipe_votes        enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminders_sent     enable row level security; -- no policies: scheduled job only

create policy "sign-up check reads it" on public.allowed_people for select to supabase_auth_admin using (true);

create policy "see self and people on my lists" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_list(id));
create policy "edit own name" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "members see list" on public.lists for select to authenticated
  using (owner_id = (select auth.uid()) or private.is_member(id));
create policy "owner edits list" on public.lists for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "owner deletes list" on public.lists for delete to authenticated
  using (owner_id = (select auth.uid()));

create policy "members see members" on public.list_members for select to authenticated
  using (private.is_member(list_id));
create policy "owner removes editors, editors may leave" on public.list_members for delete to authenticated
  using (role = 'editor' and (private.is_owner(list_id) or user_id = (select auth.uid())));

create policy "owner sees invites" on public.invites for select to authenticated using (private.is_owner(list_id));
create policy "owner creates invites" on public.invites for insert to authenticated with check (private.is_owner(list_id));
create policy "owner cancels invites" on public.invites for delete to authenticated using (private.is_owner(list_id));

create policy "members read titles" on public.titles for select to authenticated using (private.is_member(list_id));
create policy "members add titles" on public.titles for insert to authenticated
  with check (private.is_member(list_id) and added_by = (select auth.uid()));
create policy "members edit titles" on public.titles for update to authenticated
  using (private.is_member(list_id)) with check (private.is_member(list_id));

create policy "members see wants" on public.wants for select to authenticated
  using (private.is_member(private.title_list(title_id)));
create policy "want for yourself" on public.wants for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_member(private.title_list(title_id)));
create policy "unwant for yourself" on public.wants for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "members see progress" on public.progress for select to authenticated
  using (private.is_member(private.title_list(title_id)));

create policy "members see sessions" on public.watch_sessions for select to authenticated
  using (private.is_member(list_id));

create policy "members see rounds" on public.swipe_rounds for select to authenticated
  using (private.is_member(list_id));
create policy "see only your own answers" on public.swipe_votes for select to authenticated
  using (user_id = (select auth.uid()));

create policy "own devices" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- "We watched episode 5" sets both people. "Only me" sets one. A new number replaces the old, so mistakes can be fixed.
create function public.set_progress(target uuid, season_no int, episode_no int, for_both boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare list uuid := private.title_list(target);
begin
  if list is null or not private.is_member(list) then raise exception 'Not on your list'; end if;
  insert into public.progress (title_id, user_id, season, episode)
  select target, m.user_id, season_no, episode_no from public.list_members m
   where m.list_id = list and (for_both or m.user_id = auth.uid())
  on conflict (title_id, user_id, season) do update set episode = excluded.episode, updated_at = now();
end $$;

-- Watch together. All timing uses the server's clock.
create function public.start_session(target uuid, session_mode text default 'own') returns public.watch_sessions
language plpgsql security definer set search_path = '' as $$
declare list uuid := private.title_list(target); s public.watch_sessions;
begin
  if list is null or not private.is_member(list) then raise exception 'Not on your list'; end if;
  update public.watch_sessions set state = 'ended', starts_at = null where list_id = list and state <> 'ended';
  insert into public.watch_sessions (list_id, title_id, host_id, mode) values (list, target, auth.uid(), session_mode)
  returning * into s;
  return s;
end $$;
create function public.control_session(session uuid, action text) returns public.watch_sessions
language plpgsql security definer set search_path = '' as $$
declare s public.watch_sessions;
begin
  select * into s from public.watch_sessions where id = session for update;
  if s.id is null or not private.is_member(s.list_id) then raise exception 'Session not found'; end if;
  if s.state = 'ended' then raise exception 'This session has ended'; end if;
  if action = 'play' and s.state <> 'playing' then
    update public.watch_sessions set state = 'playing', starts_at = clock_timestamp() + interval '4 seconds' -- room for 3, 2, 1
     where id = session returning * into s;
  elsif action = 'pause' and s.state = 'playing' then
    update public.watch_sessions set state = 'paused', starts_at = null,
      position_ms = position_ms + greatest(0, floor(extract(epoch from clock_timestamp() - s.starts_at) * 1000))::int
     where id = session returning * into s;
  elsif action = 'end' then
    update public.watch_sessions set state = 'ended', starts_at = null where id = session returning * into s;
  elsif action not in ('play', 'pause') then raise exception 'Unknown action';
  end if;
  return s;
end $$;
create function public.server_time() returns timestamptz
language sql volatile set search_path = '' as $$ select clock_timestamp(); $$;

-- Swipe night
create function public.start_swipe(list uuid, titles uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare round uuid;
begin
  if not private.is_member(list) then raise exception 'Not your list'; end if;
  if exists (select 1 from unnest(titles) x where not exists (select 1 from public.titles t
     where t.id = x and t.list_id = list and t.deleted_at is null and t.status = 'want')) then
    raise exception 'Every title must be on this list'; end if;
  insert into public.swipe_rounds (list_id, title_ids) values (list, titles) returning id into round;
  return round;
end $$;
-- Returns true only when both people have said yes, so nothing else leaks.
create function public.cast_swipe(round uuid, title uuid, says_yes boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
declare r public.swipe_rounds;
begin
  select * into r from public.swipe_rounds where id = round for update; -- both people voting at once are handled in turn
  if r.id is null or not private.is_member(r.list_id) or not (title = any (r.title_ids)) then raise exception 'Not in this round'; end if;
  insert into public.swipe_votes (round_id, title_id, user_id, yes) values (round, title, auth.uid(), says_yes)
    on conflict (round_id, title_id, user_id) do nothing; -- an answer is final
  return (select count(*) = 2 from public.swipe_votes v where v.round_id = round and v.title_id = title and v.yes);
end $$;
create function public.swipe_matches(round uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select v.title_id from public.swipe_votes v join public.swipe_rounds r on r.id = v.round_id
  where v.round_id = round and v.yes and private.is_member(r.list_id)
  group by v.title_id having count(*) = 2;
$$;

-- Accept an invite: signed-in people only, once, before it expires.
create function public.accept_invite(invite_token uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare target uuid; me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  update public.invites set accepted_by = me, accepted_at = now()
   where token = invite_token and accepted_at is null and expires_at > now()
   returning list_id into target;
  if target is null then raise exception 'This invite has expired or was already used'; end if;
  perform 1 from public.lists where id = target for update;
  -- Refusing undoes the update above, so the invite stays usable.
  if exists (select 1 from public.list_members m where m.user_id = me and m.list_id = target) then
    raise exception 'You are already on this list'; end if;
  if exists (select 1 from public.list_members m where m.user_id = me) then
    raise exception 'You already have a list'; end if;
  if (select count(*) from public.list_members m where m.list_id = target) >= 2 then
    raise exception 'This list already has two people'; end if; -- the design is built for two
  insert into public.list_members (list_id, user_id, role) values (target, me, 'editor');
  return target;
end $$;

-- What a visitor with the link may see: no notes, no names, no ids of people, no IMDb data.
create function public.get_public_list(slug text)
returns table (list_name text, id uuid, kind public.title_kind, region public.title_region, genre text,
  title text, release_year smallint, release_date date, release_label text, status public.title_status,
  poster_url text, backdrop_url text, tint text, overview text, trailer_key text,
  runtime_min smallint, platforms text[], season_count integer, tmdb_rating numeric)
language sql stable security definer set search_path = '' as $$
  select l.name, t.id, t.kind, t.region, t.genre, t.title, t.release_year, t.release_date, t.release_label,
         t.status, t.poster_url, t.backdrop_url, t.tint, t.overview, t.trailer_key,
         t.runtime_min, t.platforms, cardinality(t.season_episodes), t.tmdb_rating
  from public.lists l join public.titles t on t.list_id = l.id
  where l.public_slug = slug and t.deleted_at is null and t.kind <> 'unsorted';
$$;

-- Table permissions, stated outright rather than relying on project defaults.
revoke all on public.allowed_people, public.profiles, public.lists, public.list_members, public.invites, public.titles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, partner_label, partner_pronoun) on public.profiles to authenticated;
grant select, delete on public.lists to authenticated;
grant update (name, public_slug) on public.lists to authenticated;
grant select, delete on public.list_members to authenticated;
grant select, delete on public.invites to authenticated;
grant insert (list_id) on public.invites to authenticated;
grant select, insert, update on public.titles to authenticated;
revoke all on public.wants, public.progress, public.watch_sessions, public.swipe_rounds, public.swipe_votes, public.push_subscriptions, public.reminders_sent from anon, authenticated;
grant select, delete on public.wants to authenticated;
grant insert (title_id) on public.wants to authenticated;
grant select on public.progress, public.watch_sessions, public.swipe_rounds, public.swipe_votes to authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on all tables in schema public to service_role;
grant usage on schema public to supabase_auth_admin;
grant select on public.allowed_people to supabase_auth_admin;

revoke execute on all functions in schema private from public;
grant execute on function private.is_member(uuid), private.is_owner(uuid), private.shares_list(uuid), private.title_list(uuid) to authenticated;
revoke execute on function public.accept_invite(uuid), public.get_public_list(text) from public, anon, authenticated;
grant execute on function public.accept_invite(uuid) to authenticated;
revoke execute on function public.set_progress(uuid, int, int, boolean), public.start_session(uuid, text), public.control_session(uuid, text),
  public.server_time(), public.start_swipe(uuid, uuid[]), public.cast_swipe(uuid, uuid, boolean), public.swipe_matches(uuid) from public, anon, authenticated;
grant execute on function public.set_progress(uuid, int, int, boolean), public.start_session(uuid, text), public.control_session(uuid, text),
  public.server_time(), public.start_swipe(uuid, uuid[]), public.cast_swipe(uuid, uuid, boolean), public.swipe_matches(uuid) to authenticated;
grant execute on function public.get_public_list(text) to anon, authenticated;
revoke execute on function public.only_allowed_people(jsonb), public.open_list() from public, anon, authenticated;
grant execute on function public.only_allowed_people(jsonb) to supabase_auth_admin;
grant execute on function public.open_list() to authenticated;

-- Live updates
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.titles, public.wants, public.progress, public.watch_sessions, public.swipe_rounds;
  end if;
end $$;

-- Private channels named 'list:<list id>' carry presence, "I'm ready" and streaming handshakes.
create function private.topic_list(topic text) returns uuid
language sql immutable set search_path = '' as $$
  select case when topic ~ '^list:[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then substr(topic, 6)::uuid end;
$$;
revoke execute on function private.topic_list(text) from public;
grant execute on function private.topic_list(text) to authenticated;
do $$ begin
  if to_regclass('realtime.messages') is not null then
    execute $p$create policy "members listen on their list" on realtime.messages for select to authenticated
      using (extension in ('broadcast', 'presence') and private.is_member(private.topic_list((select realtime.topic()))))$p$;
    execute $p$create policy "members send on their list" on realtime.messages for insert to authenticated
      with check (extension in ('broadcast', 'presence') and private.is_member(private.topic_list((select realtime.topic()))))$p$;
  end if;
end $$;
