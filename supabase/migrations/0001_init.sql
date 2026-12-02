-- XMS.CREAT : schéma initial (comptes, CV, lettres) sécurisé par RLS

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  first_name text,
  created_at timestamptz not null default now()
);

create table public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null default 'Mon CV',
  level text not null check (level in ('debutant','intermediaire','confirme')),
  template_id text not null,
  content jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cover_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  resume_id uuid references public.resumes(id) on delete set null,
  title text not null default 'Ma lettre',
  job_title text,
  company text,
  content jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index resumes_user_idx on public.resumes(user_id);
create index cover_letters_user_idx on public.cover_letters(user_id);
create index cover_letters_resume_idx on public.cover_letters(resume_id);

alter table public.profiles enable row level security;
alter table public.resumes enable row level security;
alter table public.cover_letters enable row level security;

create policy "profil: lecture" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profil: modification" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "cv: lecture" on public.resumes for select to authenticated using ((select auth.uid()) = user_id);
create policy "cv: ajout" on public.resumes for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "cv: modification" on public.resumes for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "cv: suppression" on public.resumes for delete to authenticated using ((select auth.uid()) = user_id);

create policy "lettre: lecture" on public.cover_letters for select to authenticated using ((select auth.uid()) = user_id);
create policy "lettre: ajout" on public.cover_letters for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "lettre: modification" on public.cover_letters for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "lettre: suppression" on public.cover_letters for delete to authenticated using ((select auth.uid()) = user_id);

-- updated_at automatique
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create trigger resumes_touch before update on public.resumes for each row execute function public.touch_updated_at();
create trigger cover_letters_touch before update on public.cover_letters for each row execute function public.touch_updated_at();

-- profil créé à l'inscription
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, first_name) values (new.id, new.raw_user_meta_data->>'first_name');
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- suppression du compte par la personne elle-même
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'non connecté'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
