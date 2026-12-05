-- Vidéos d'entraînement à l'entretien (page visible après connexion).
-- Niveau 1 : « entretiens-public », pour tous les comptes. Niveaux 2 et 3 : « entretiens », réservés aux pass Plus et Pro (avant : Pro seulement).
drop policy if exists "entretiens : lecture Pro" on storage.objects;
drop policy if exists "entretiens : lecture Plus et Pro" on storage.objects;
create policy "entretiens : lecture Plus et Pro" on storage.objects for select to authenticated
  using (bucket_id = 'entretiens' and (select public.has_paid_pass()));
