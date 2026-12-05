-- Vidéos d'entraînement à l'entretien : réservées aux pass Plus et Pro (avant : niveaux 2 et 3 pour Pro, niveau 1 public).
-- Les trois vidéos sont lues depuis le compartiment privé « entretiens ».
-- « entretiens-public » ne garde que les images d'aperçu (niveau-1.jpg, niveau-2.jpg, niveau-3.jpg).
-- À faire dans Supabase → Storage : copier niveau-1.mp4 dans « entretiens », puis le supprimer de « entretiens-public ».
drop policy if exists "entretiens : lecture Pro" on storage.objects;
create policy "entretiens : lecture Plus et Pro" on storage.objects for select to authenticated
  using (bucket_id = 'entretiens' and (select public.has_paid_pass()));

update storage.buckets set allowed_mime_types = array['image/jpeg'] where id = 'entretiens-public';
