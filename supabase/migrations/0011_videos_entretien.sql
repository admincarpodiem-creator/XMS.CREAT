-- Vidéos d'entraînement à l'entretien.
-- « entretiens-public » : niveau 1 et images d'aperçu, lisibles par tous.
-- « entretiens » : niveaux 2 et 3, lisibles seulement avec un pass Pro en cours (liens signés créés par le navigateur).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('entretiens-public', 'entretiens-public', true, 52428800, array['video/mp4', 'image/jpeg']),
  ('entretiens', 'entretiens', false, 52428800, array['video/mp4'])
on conflict (id) do nothing;

create policy "entretiens : lecture Pro" on storage.objects for select to authenticated
  using (bucket_id = 'entretiens' and (select public.has_pro()));
