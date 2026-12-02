-- Allow signed-in users to use the Data API; RLS policies still restrict
-- each request to rows owned by auth.uid().
grant select, insert, update, delete on table public.resumes to authenticated;
grant select, insert, update, delete on table public.cover_letters to authenticated;

