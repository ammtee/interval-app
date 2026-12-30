-- When somebody leaves a list, or is removed, what was theirs on it goes too. Otherwise their wants
-- and episodes would look like those of the next person who joins. Titles they added stay.
-- Who may remove whom is in 0001: the owner removes the other person, who may also leave.

create function private.forget_member() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.wants w using public.titles t
   where t.id = w.title_id and t.list_id = old.list_id and w.user_id = old.user_id;
  delete from public.progress p using public.titles t
   where t.id = p.title_id and t.list_id = old.list_id and p.user_id = old.user_id;
  -- These were shared by those two people, and mean nothing to anybody else.
  delete from public.swipe_rounds where list_id = old.list_id;
  delete from public.watch_sessions where list_id = old.list_id;
  return null;
end $$;
revoke execute on function private.forget_member() from public;

create trigger forget_member after delete on public.list_members
  for each row execute function private.forget_member();
