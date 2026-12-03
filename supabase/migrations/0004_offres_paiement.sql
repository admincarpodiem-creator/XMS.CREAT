-- XMS.CREAT : offres payantes (pass Plus / Pro), commandes, usage de l'IA, suivi des candidatures.
-- Le navigateur lit ses propres lignes ; seul le serveur (clé secrète) écrit commandes, pass et usage IA.

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null, -- la vente reste en comptabilité si le compte est supprimé
  email text,
  offer text not null check (offer in ('plus','pro')),
  amount_cents integer not null check (amount_cents > 0),
  checkout_id text unique,
  status text not null default 'PENDING' check (status in ('PENDING','PAID','FAILED','EXPIRED','REFUNDED')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table public.passes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  offer text not null check (offer in ('plus','pro')),
  order_id uuid unique references public.orders(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  created_at timestamptz not null default now()
);

create table public.ai_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('reformulate','letter','analysis')),
  created_at timestamptz not null default now()
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  company text not null check (length(company) between 1 and 200),
  job_title text check (length(job_title) <= 200),
  status text not null default 'a_envoyer' check (status in ('a_envoyer','envoyee','relance','entretien','refus','acceptee')),
  applied_on date,
  follow_up_on date,
  notes text check (length(notes) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index orders_user_idx on public.orders(user_id);
create index passes_user_idx on public.passes(user_id, ends_at);
create index ai_usage_user_idx on public.ai_usage(user_id, created_at);
create index applications_user_idx on public.applications(user_id);
create trigger applications_touch before update on public.applications for each row execute function public.touch_updated_at();

-- Offre active la plus haute d'une personne (pro > plus > essentiel).
create function public.current_plan(uid uuid)
returns table (offer text, starts_at timestamptz, ends_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.offer, p.starts_at, p.ends_at from public.passes p
  where p.user_id = uid and p.starts_at <= now() and p.ends_at > now()
  order by (p.offer = 'pro') desc, p.ends_at desc limit 1
$$;
revoke execute on function public.current_plan(uuid) from public, anon, authenticated;

create function public.has_pro() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.passes p where p.user_id = auth.uid() and p.offer = 'pro' and p.starts_at <= now() and p.ends_at > now())
$$;
revoke execute on function public.has_pro() from public, anon;
grant execute on function public.has_pro() to authenticated;

alter table public.orders enable row level security;
alter table public.passes enable row level security;
alter table public.ai_usage enable row level security;
alter table public.applications enable row level security;

create policy "commande: lecture" on public.orders for select to authenticated using ((select auth.uid()) = user_id);
create policy "pass: lecture" on public.passes for select to authenticated using ((select auth.uid()) = user_id);
create policy "ia: lecture" on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);

create policy "candidature: lecture" on public.applications for select to authenticated using ((select auth.uid()) = user_id);
create policy "candidature: ajout" on public.applications for insert to authenticated with check ((select auth.uid()) = user_id and (select public.has_pro()));
create policy "candidature: modification" on public.applications for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id and (select public.has_pro()));
create policy "candidature: suppression" on public.applications for delete to authenticated using ((select auth.uid()) = user_id);

grant select on table public.orders, public.passes, public.ai_usage to authenticated;
grant select, insert, update, delete on table public.applications to authenticated;
revoke truncate, references, trigger on table public.orders, public.passes, public.ai_usage, public.applications from anon, authenticated;
revoke all on table public.orders, public.passes, public.ai_usage, public.applications from anon;
revoke insert, update, delete on table public.orders, public.passes, public.ai_usage from authenticated;
grant execute on function public.current_plan(uuid) to service_role;
grant all on table public.orders, public.passes, public.ai_usage, public.applications to service_role;
