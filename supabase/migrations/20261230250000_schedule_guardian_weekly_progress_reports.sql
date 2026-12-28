-- Weekly Guardian progress report notifications (India time: Sunday 21:00).
create or replace function abacus.create_guardian_weekly_report_notifications()
returns integer language plpgsql security definer
set search_path = pg_catalog, abacus as $$
declare v_today date := (now() at time zone 'Asia/Kolkata')::date; v_inserted integer := 0;
begin
 with eligible as (
  select r.id registration_id,r.guardian_user_id,r.student_display_name,r.public_registration_id,
   count(pa.id)::integer practice_count,
   case when coalesce(sum(pa.total_marks),0)>0 then round((sum(pa.score)/sum(pa.total_marks))*100)::integer else null end average_percent
  from abacus.registrations r left join abacus.practice_attempts pa on pa.registration_id=r.id and pa.status='submitted' and pa.practice_date between v_today-6 and v_today
  where r.guardian_user_id is not null and r.registration_status='confirmed' and r.eligibility_status='approved'
  group by r.id,r.guardian_user_id,r.student_display_name,r.public_registration_id
 ), inserted as (
  insert into abacus.notifications(recipient_user_id,category,title,body,target_path,dedupe_key)
  select e.guardian_user_id,'weekly_progress','Weekly practice report is ready',
   case when e.practice_count=0 then 'Weekly report for '||e.student_display_name||' is ready. No submitted practice was recorded in the last 7 days.'
   else 'Weekly report for '||e.student_display_name||' is ready: '||e.practice_count||' completed practice(s), average accuracy '||coalesce(e.average_percent::text||'%','not available')||'.' end,
   '/guardian','weekly-report:'||e.registration_id::text||':'||v_today::text
  from eligible e on conflict(dedupe_key) do nothing returning 1
 ) select count(*)::integer into v_inserted from inserted;
 return v_inserted;
end; $$;
revoke all on function abacus.create_guardian_weekly_report_notifications() from public,anon,authenticated;
grant execute on function abacus.create_guardian_weekly_report_notifications() to service_role;
select cron.schedule('guardian-weekly-progress-report','30 15 * * 0',$$select abacus.create_guardian_weekly_report_notifications();$$);
