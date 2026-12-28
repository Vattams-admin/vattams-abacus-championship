
create or replace function abacus.guardian_practice_progress(p_guardian_user_id uuid)
returns jsonb language sql security definer set search_path=abacus,pg_temp
as $$
with guardian_regs as (
 select r.id,r.student_display_name,r.public_registration_id
 from abacus.registrations r
 where r.guardian_user_id=p_guardian_user_id
   and r.registration_status='confirmed'
   and r.eligibility_status='approved'
), stats as (
 select gr.id registration_id,gr.student_display_name,gr.public_registration_id,
 count(pa.id) filter(where pa.status='submitted')::int completed_practices,
 count(distinct pa.practice_date) filter(where pa.status='submitted')::int practice_days,
 coalesce(round(avg(100.0*pa.score/nullif(pa.total_marks,0)) filter(where pa.status='submitted'),1),0) average_percent,
 coalesce(max(pa.score) filter(where pa.status='submitted'),0) best_score,
 coalesce(max(pa.total_marks) filter(where pa.status='submitted'),0) best_total
 from guardian_regs gr left join abacus.practice_attempts pa on pa.registration_id=gr.id
 group by gr.id,gr.student_display_name,gr.public_registration_id
), recent as (
 select gr.id registration_id,
 coalesce((select jsonb_agg(jsonb_build_object('date',x.practice_date,'score',x.score,'total',x.total_marks,
 'percent',round(100.0*x.score/nullif(x.total_marks,0),1)) order by x.practice_date desc)
 from (select pa.practice_date,pa.score,pa.total_marks from abacus.practice_attempts pa
 where pa.registration_id=gr.id and pa.status='submitted' order by pa.practice_date desc limit 30) x),'[]'::jsonb) recent
 from guardian_regs gr
)
select coalesce(jsonb_agg(jsonb_build_object('registration_id',s.registration_id,'student_name',s.student_display_name,
 'public_registration_id',s.public_registration_id,'completed_practices',s.completed_practices,
 'practice_days',s.practice_days,'average_percent',s.average_percent,'best_score',s.best_score,
 'best_total',s.best_total,'recent',r.recent) order by s.student_display_name),'[]'::jsonb)
from stats s join recent r on r.registration_id=s.registration_id;
$$;
revoke all on function abacus.guardian_practice_progress(uuid) from public,anon,authenticated;
grant execute on function abacus.guardian_practice_progress(uuid) to service_role;
