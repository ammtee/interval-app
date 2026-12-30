-- "We watched episode 5": whoever is behind moves up to it, and nobody moves back.
-- set_progress stays for "Only me", and for tapping an episode, where moving back is the point.

create function public.watched_together(target uuid, season_no int, episode_no int) returns void
language plpgsql security definer set search_path = '' as $$
declare list uuid := private.title_list(target);
begin
  if list is null or not private.is_member(list) then raise exception 'Not on your list'; end if;
  insert into public.progress as p (title_id, user_id, season, episode)
  select target, m.user_id, season_no, episode_no from public.list_members m where m.list_id = list
  on conflict (title_id, user_id, season) do update
    set episode = greatest(p.episode, excluded.episode), updated_at = now();
end $$;

revoke execute on function public.watched_together(uuid, int, int) from public, anon, authenticated;
grant execute on function public.watched_together(uuid, int, int) to authenticated;
