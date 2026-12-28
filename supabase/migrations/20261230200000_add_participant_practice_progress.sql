create or replace function abacus.participant_practice_progress(p_user_id uuid)
returns jsonb language sql security definer set search_path = abacus, pg_temp
as $$
with mine as (
 select pa.id,pa.practice_date,pa.status,pa.score,pa.total_marks,pa.submitted_at
 from abacus.practice_attempts pa join abacus.registrations r on r.id=pa.registration_id
 where r.student_user_id=p_user_id and r.registration_status='confirmed' and r.eligibility_status='approved'
), stats as (
 select count(*) filter(where status='submitted')::int completed,
 coalesce(round(avg(100.0*score/nullif(total_marks,0)) filter(where status='submitted'),1),0) average_percent,
 coalesce(max(score),0) best_score,coalesce(max(total_marks),0) best_total,
 count(distinct practice_date) filter(where status='submitted')::int practice_days from mine
), recent as (
 select coalesce(jsonb_agg(jsonb_build_object('date',practice_date,'score',score,'total',total_marks,
 'percent',round(100.0*score/nullif(total_marks,0),1),'status',status,'submitted_at',submitted_at)
 order by practice_date desc),'[]'::jsonb) items
 from (select * from mine order by practice_date desc limit 30) x
)
select jsonb_build_object('completed_practices',stats.completed,'average_percent',stats.average_percent,
 'best_score',stats.best_score,'best_total',stats.best_total,'practice_days',stats.practice_days,'recent',recent.items)
from stats cross join recent;
$$;
revoke all on function abacus.participant_practice_progress(uuid) from public,anon,authenticated;
grant execute on function abacus.participant_practice_progress(uuid) to service_role;
