-- XMS.CREAT : mesure d'audience anonyme (page, jour, source). Ni IP, ni cookie, ni compte.
create table public.page_views (
  id bigint generated always as identity primary key,
  day date not null default (now() at time zone 'Europe/Paris')::date,
  path text not null check (char_length(path) between 1 and 200),
  source text not null check (char_length(source) between 1 and 80),
  created_at timestamptz not null default now()
);
create index page_views_day_idx on public.page_views(day);
alter table public.page_views enable row level security;
revoke all on table public.page_views from public, anon, authenticated;
grant all on table public.page_views to service_role;

-- Tableau de bord de l'admin : total, période précédente, jours (y compris à zéro), pages et sources.
create function public.admin_traffic(days int)
returns jsonb language sql stable security definer set search_path = '' as $$
  with p as (
    select greatest(1, least(coalesce(days, 7), 90)) as n,
           (now() at time zone 'Europe/Paris')::date as today
  ), cur as (
    select v.* from public.page_views v, p where v.day > p.today - p.n and v.day <= p.today
  )
  select jsonb_build_object(
    'total', (select count(*) from cur),
    'previous', (select count(*) from public.page_views v, p where v.day > p.today - 2 * p.n and v.day <= p.today - p.n),
    'daily', (select jsonb_agg(jsonb_build_object('day', d::date, 'views', (select count(*) from cur where cur.day = d::date)) order by d)
              from p, generate_series(p.today - p.n + 1, p.today, interval '1 day') d),
    'pages', coalesce((select jsonb_agg(jsonb_build_object('path', path, 'views', c) order by c desc) from (select path, count(*) c from cur group by path order by c desc limit 10) x), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(jsonb_build_object('source', source, 'views', c) order by c desc) from (select source, count(*) c from cur where source <> 'interne' group by source order by c desc limit 10) x), '[]'::jsonb)
  )
$$;
revoke execute on function public.admin_traffic(int) from public, anon, authenticated;
grant execute on function public.admin_traffic(int) to service_role;
