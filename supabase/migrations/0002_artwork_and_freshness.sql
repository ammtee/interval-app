-- Artwork for full-screen views, and when a title's details were last fetched.
-- Neither is added to get_public_list, so visitors see exactly what they saw before.

alter table public.titles
  add column clean_poster_url text,   -- a poster without words, so the title is not written twice
  add column details_at timestamptz;  -- TMDB allows its details to be kept for 6 months at most

-- The refresh looks for the oldest details first.
create index titles_details_idx on public.titles (details_at) where details_at is not null and deleted_at is null;
