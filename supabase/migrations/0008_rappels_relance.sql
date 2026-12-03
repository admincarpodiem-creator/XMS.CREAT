-- Rappels de relance par e-mail : choix du client et liste du jour (réservée au serveur).
alter table public.profiles add column if not exists followup_emails boolean not null default true;

create or replace function public.due_followups(day date)
returns table (user_id uuid, email text, first_name text, items jsonb)
language sql stable security definer set search_path = '' as $$
  select a.user_id, u.email::text, p.first_name,
         jsonb_agg(jsonb_build_object('company', a.company, 'job_title', a.job_title) order by a.company)
  from public.applications a
  join auth.users u on u.id = a.user_id
  left join public.profiles p on p.id = a.user_id
  where a.follow_up_on = day
    and a.status not in ('refus', 'acceptee')
    and coalesce(p.followup_emails, true)
    and exists (select 1 from public.passes s where s.user_id = a.user_id and s.offer = 'pro' and s.starts_at <= now() and s.ends_at > now())
  group by a.user_id, u.email, p.first_name
$$;

revoke execute on function public.due_followups(date) from public, anon, authenticated;
grant execute on function public.due_followups(date) to service_role;
