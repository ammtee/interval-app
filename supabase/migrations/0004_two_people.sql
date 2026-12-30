-- Friends see what is still to watch, and nothing about what was finished. The list's name, the
-- titles' ids and their status are no longer sent at all, so a page cannot show them by mistake.

drop function public.get_public_list(text);
create function public.get_public_list(slug text)
returns table (kind public.title_kind, region public.title_region, genre text,
  title text, release_year smallint, release_date date, release_label text,
  poster_url text, backdrop_url text, tint text, overview text, trailer_key text,
  runtime_min smallint, platforms text[], season_count integer, tmdb_rating numeric)
language sql stable security definer set search_path = '' as $$
  select t.kind, t.region, t.genre, t.title, t.release_year, t.release_date, t.release_label,
         t.poster_url, t.backdrop_url, t.tint, t.overview, t.trailer_key,
         t.runtime_min, t.platforms, cardinality(t.season_episodes), t.tmdb_rating
  from public.lists l join public.titles t on t.list_id = l.id
  where l.public_slug = slug and t.status = 'want' and t.deleted_at is null and t.kind <> 'unsorted'
  order by t.created_at desc, t.id;
$$;

revoke execute on function public.get_public_list(text) from public, anon, authenticated;
grant execute on function public.get_public_list(text) to anon, authenticated;

-- So the owner's phone notices when the other person joins. Members alone may read these rows.
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.list_members;
  end if;
end $$;
