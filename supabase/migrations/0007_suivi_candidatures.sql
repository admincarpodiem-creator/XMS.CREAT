-- Suivi des candidatures : lien de l'annonce et contact (les notes existent déjà).
alter table public.applications
  add column if not exists job_url text check (job_url is null or (length(job_url) <= 500 and job_url ~* '^https?://')),
  add column if not exists contact text check (contact is null or length(contact) <= 300);
