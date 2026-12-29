create or replace function abacus.participant_full_practice_history(p_user_id uuid)
returns jsonb language sql security definer set search_path = abacus, pg_temp
as $$
 select coalesce(jsonb_agg(jsonb_build_object(
   'date',pa.practice_date,'score',pa.score,'total',pa.total_marks,
   'percent',round(100.0*pa.score/nullif(pa.total_marks,0),1)
 ) order by pa.practice_date desc,pa.submitted_at desc),'[]'::jsonb)
 from abacus.practice_attempts pa
 join abacus.registrations r on r.id=pa.registration_id
 where r.student_user_id=p_user_id
   and r.registration_status='confirmed' and r.eligibility_status='approved'
   and pa.status='submitted';
$$;
create or replace function abacus.guardian_full_practice_history(p_guardian_user_id uuid,p_registration_id uuid)
returns jsonb language sql security definer set search_path = abacus, pg_temp
as $$
 select coalesce(jsonb_agg(jsonb_build_object(
   'date',pa.practice_date,'score',pa.score,'total',pa.total_marks,
   'percent',round(100.0*pa.score/nullif(pa.total_marks,0),1)
 ) order by pa.practice_date desc,pa.submitted_at desc),'[]'::jsonb)
 from abacus.practice_attempts pa
 join abacus.registrations r on r.id=pa.registration_id
 where r.id=p_registration_id and r.guardian_user_id=p_guardian_user_id
   and r.registration_status='confirmed' and r.eligibility_status='approved'
   and pa.status='submitted';
$$;
revoke all on function abacus.participant_full_practice_history(uuid) from public,anon,authenticated;
revoke all on function abacus.guardian_full_practice_history(uuid,uuid) from public,anon,authenticated;
grant execute on function abacus.participant_full_practice_history(uuid) to service_role;
grant execute on function abacus.guardian_full_practice_history(uuid,uuid) to service_role;