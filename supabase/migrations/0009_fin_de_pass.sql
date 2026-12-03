-- Message 3 jours avant la fin d'un pass : choix du client et liste du jour (réservée au serveur).
alter table public.profiles add column if not exists pass_emails boolean not null default true;

create or replace function public.ending_passes(day date)
returns table (user_id uuid, email text, first_name text, offer text, ends_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select distinct on (p.user_id) p.user_id, u.email::text, pr.first_name, p.offer, p.ends_at
  from public.passes p
  join auth.users u on u.id = p.user_id
  left join public.profiles pr on pr.id = p.user_id
  where (p.ends_at at time zone 'Europe/Paris')::date = day
    and p.starts_at <= now()
    and coalesce(pr.pass_emails, true)
    and not exists (select 1 from public.passes q where q.user_id = p.user_id and q.ends_at > p.ends_at)
  order by p.user_id, (p.offer = 'pro') desc
$$;

revoke execute on function public.ending_passes(date) from public, anon, authenticated;
grant execute on function public.ending_passes(date) to service_role;
