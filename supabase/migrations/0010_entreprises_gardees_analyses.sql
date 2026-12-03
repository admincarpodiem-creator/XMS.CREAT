-- Entreprises gardées (Plus et Pro) et analyses d'offre enregistrées (Pro).

-- Vrai si l'utilisateur connecté a un pass Plus ou Pro en cours.
create or replace function public.has_paid_pass() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.passes p where p.user_id = auth.uid() and p.starts_at <= now() and p.ends_at > now())
$$;
revoke execute on function public.has_paid_pass() from public, anon;
grant execute on function public.has_paid_pass() to authenticated;

create table public.saved_companies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  siret text not null check (siret ~ '^\d{9,14}$'),
  name text not null check (length(name) between 1 and 300),
  address text check (length(address) <= 300),
  activity text check (length(activity) <= 200),
  size text check (length(size) <= 100),
  hiring boolean not null default false,
  job text check (length(job) <= 200),
  email text check (length(email) <= 200),
  phone text check (length(phone) <= 40),
  website text check (website is null or (length(website) <= 300 and website ~* '^https?://')),
  created_at timestamptz not null default now(),
  unique (user_id, siret)
);
create index saved_companies_user_idx on public.saved_companies(user_id, created_at desc);
alter table public.saved_companies enable row level security;
create policy "entreprise gardée : lecture" on public.saved_companies for select to authenticated using ((select auth.uid()) = user_id);
create policy "entreprise gardée : ajout" on public.saved_companies for insert to authenticated with check ((select auth.uid()) = user_id and (select public.has_paid_pass()));
create policy "entreprise gardée : suppression" on public.saved_companies for delete to authenticated using ((select auth.uid()) = user_id);

create table public.offer_analyses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  resume_title text check (length(resume_title) <= 200),
  title text not null check (length(title) between 1 and 200),
  ad text not null check (length(ad) between 30 and 8000),
  score int not null check (score between 0 and 100),
  result jsonb not null,
  created_at timestamptz not null default now()
);
create index offer_analyses_user_idx on public.offer_analyses(user_id, created_at desc);
alter table public.offer_analyses enable row level security;
create policy "analyse : lecture" on public.offer_analyses for select to authenticated using ((select auth.uid()) = user_id);
create policy "analyse : ajout" on public.offer_analyses for insert to authenticated with check ((select auth.uid()) = user_id and (select public.has_pro()));
create policy "analyse : suppression" on public.offer_analyses for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, delete on table public.saved_companies, public.offer_analyses to authenticated;
revoke all on table public.saved_companies, public.offer_analyses from anon;
grant all on table public.saved_companies, public.offer_analyses to service_role;
