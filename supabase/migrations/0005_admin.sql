-- XMS.CREAT : espace administrateur. Journal des actions et lecture des membres, réservés au serveur (service_role).

create table public.admin_actions (
  id bigint generated always as identity primary key,
  admin_id uuid not null,
  action text not null,
  target_user_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_actions_created_idx on public.admin_actions(created_at desc);
alter table public.admin_actions enable row level security;
revoke all on table public.admin_actions from public, anon, authenticated;
grant all on table public.admin_actions to service_role;

-- Liste des membres avec offre en cours et compteurs. Jamais le contenu des CV ni des lettres.
create function public.admin_members(q text, lim int, off int)
returns table (id uuid, email text, first_name text, created_at timestamptz, last_sign_in_at timestamptz, banned_until timestamptz,
               offer text, ends_at timestamptz, resumes int, letters int, ai int, total bigint)
language sql stable security definer set search_path = '' as $$
  with m as (
    select u.id, u.email::text as email, p.first_name, u.created_at, u.last_sign_in_at, u.banned_until
    from auth.users u left join public.profiles p on p.id = u.id
    where coalesce(q, '') = ''
       or u.email ilike '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%'
       or p.first_name ilike '%' || replace(replace(replace(q, '\', '\\'), '%', '\%'), '_', '\_') || '%'
  )
  select m.id, m.email, m.first_name, m.created_at, m.last_sign_in_at, m.banned_until,
         cp.offer, cp.ends_at,
         (select count(*)::int from public.resumes r where r.user_id = m.id),
         (select count(*)::int from public.cover_letters c where c.user_id = m.id),
         (select count(*)::int from public.ai_usage a where a.user_id = m.id),
         count(*) over ()
  from m left join lateral public.current_plan(m.id) cp on true
  order by m.created_at desc
  limit greatest(1, least(coalesce(lim, 50), 200)) offset greatest(0, coalesce(off, 0))
$$;

create function public.admin_member(uid uuid)
returns table (id uuid, email text, first_name text, created_at timestamptz, last_sign_in_at timestamptz, banned_until timestamptz,
               offer text, ends_at timestamptz, resumes int, letters int, ai int)
language sql stable security definer set search_path = '' as $$
  select u.id, u.email::text, p.first_name, u.created_at, u.last_sign_in_at, u.banned_until, cp.offer, cp.ends_at,
         (select count(*)::int from public.resumes r where r.user_id = u.id),
         (select count(*)::int from public.cover_letters c where c.user_id = u.id),
         (select count(*)::int from public.ai_usage a where a.user_id = u.id)
  from auth.users u left join public.profiles p on p.id = u.id left join lateral public.current_plan(u.id) cp on true
  where u.id = uid
$$;

revoke execute on function public.admin_members(text, int, int) from public, anon, authenticated;
revoke execute on function public.admin_member(uuid) from public, anon, authenticated;
grant execute on function public.admin_members(text, int, int) to service_role;
grant execute on function public.admin_member(uuid) to service_role;
