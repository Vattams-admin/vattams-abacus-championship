create or replace function abacus.participant_practice_history_page(p_user_id uuid,p_page integer default 1,p_page_size integer default 500)
returns jsonb language sql security definer set search_path = abacus, pg_temp
as $$
 with scoped as materialized (
   select pa.practice_date,pa.score,pa.total_marks,pa.submitted_at
   from abacus.practice_attempts pa join abacus.registrations r on r.id=pa.registration_id
   where r.student_user_id=p_user_id and r.registration_status='confirmed' and r.eligibility_status='approved' and pa.status='submitted'
 ), page_rows as (
   select * from scoped order by practice_date desc,submitted_at desc
   limit greatest(1,least(coalesce(p_page_size,500),500))
   offset (greatest(coalesce(p_page,1),1)-1)*greatest(1,least(coalesce(p_page_size,500),500))
 )
 select jsonb_build_object(
  'records',coalesce((select jsonb_agg(jsonb_build_object('date',practice_date,'score',score,'total',total_marks,'percent',round(100.0*score/nullif(total_marks,0),1)) order by practice_date desc,submitted_at desc) from page_rows),'[]'::jsonb),
  'total_count',(select count(*) from scoped),'page',greatest(coalesce(p_page,1),1),'page_size',greatest(1,least(coalesce(p_page_size,500),500))
 );
$$;
create or replace function abacus.guardian_practice_history_page(p_guardian_user_id uuid,p_registration_id uuid,p_page integer default 1,p_page_size integer default 500)
returns jsonb language sql security definer set search_path = abacus, pg_temp
as $$
 with scoped as materialized (
   select pa.practice_date,pa.score,pa.total_marks,pa.submitted_at
   from abacus.practice_attempts pa join abacus.registrations r on r.id=pa.registration_id
   where r.id=p_registration_id and r.guardian_user_id=p_guardian_user_id and r.registration_status='confirmed' and r.eligibility_status='approved' and pa.status='submitted'
 ), page_rows as (
   select * from scoped order by practice_date desc,submitted_at desc
   limit greatest(1,least(coalesce(p_page_size,500),500))
   offset (greatest(coalesce(p_page,1),1)-1)*greatest(1,least(coalesce(p_page_size,500),500))
 )
 select jsonb_build_object(
  'records',coalesce((select jsonb_agg(jsonb_build_object('date',practice_date,'score',score,'total',total_marks,'percent',round(100.0*score/nullif(total_marks,0),1)) order by practice_date desc,submitted_at desc) from page_rows),'[]'::jsonb),
  'total_count',(select count(*) from scoped),'page',greatest(coalesce(p_page,1),1),'page_size',greatest(1,least(coalesce(p_page_size,500),500))
 );
$$;
revoke all on function abacus.participant_practice_history_page(uuid,integer,integer) from public,anon,authenticated;
revoke all on function abacus.guardian_practice_history_page(uuid,uuid,integer,integer) from public,anon,authenticated;
grant execute on function abacus.participant_practice_history_page(uuid,integer,integer) to service_role;
grant execute on function abacus.guardian_practice_history_page(uuid,uuid,integer,integer) to service_role;
