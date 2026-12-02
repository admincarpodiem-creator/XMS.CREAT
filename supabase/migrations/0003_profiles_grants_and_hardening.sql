-- Le profil est lisible et modifiable par son propriétaire (RLS limite à auth.uid()).
-- L'insertion passe par le déclencheur handle_new_user, la suppression par cascade.
grant select, update on table public.profiles to authenticated;

-- TRUNCATE ignore les politiques RLS : on le retire, ainsi que REFERENCES et TRIGGER,
-- inutiles aux rôles utilisés par le navigateur.
revoke truncate, references, trigger on table public.profiles, public.resumes, public.cover_letters from anon, authenticated;
