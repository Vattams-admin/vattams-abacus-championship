create extension if not exists pg_cron with schema pg_catalog;

create or replace function abacus.create_guardian_missed_practice_notifications()
returns integer
language plpgsql
security definer
set search_path = pg_catalog, abacus
as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_inserted integer := 0;
begin
  insert into abacus.notifications
    (recipient_user_id, category, title, body, target_path, dedupe_key)
  select
    r.guardian_user_id,
    'practice',
    'Daily practice reminder',
    coalesce(r.student_display_name, 'Your child') ||
      ' has not completed today’s VATTAMS Abacus practice yet.',
    '/?section=account',
    'practice-missed:' || r.id::text || ':' || v_today::text
  from abacus.registrations r
  where r.guardian_user_id is not null
    and r.registration_status = 'confirmed'
    and r.eligibility_status = 'approved'
    and not exists (
      select 1
      from abacus.practice_attempts pa
      where pa.registration_id = r.id
        and pa.practice_date = v_today
        and pa.status = 'submitted'
    )
  on conflict (recipient_user_id, dedupe_key) do nothing;

  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;

revoke all on function abacus.create_guardian_missed_practice_notifications() from public, anon, authenticated;

select cron.unschedule(jobid)
from cron.job
where jobname = 'guardian-missed-practice-daily';

select cron.schedule(
  'guardian-missed-practice-daily',
  '0 15 * * *',
  $$select abacus.create_guardian_missed_practice_notifications();$$
);
