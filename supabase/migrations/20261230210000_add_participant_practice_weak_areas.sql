create or replace function abacus.participant_practice_weak_areas(p_user_id uuid)
returns jsonb
language sql
security definer
set search_path = pg_catalog, abacus
as $function$
  with eligible_attempts as (
    select a.id
    from abacus.practice_attempts a
    join abacus.registrations r on r.id = a.registration_id
    where r.student_user_id = p_user_id
      and r.registration_status = 'confirmed'
      and r.eligibility_status = 'approved'
      and a.status = 'submitted'
  ),
  question_results as (
    select b.operation_profile,
      (resp.response_payload #>> '{}') is not null as answered,
      (resp.response_payload #>> '{}') = (q.correct_answer #>> '{}') as is_correct
    from eligible_attempts a
    join abacus.practice_attempt_questions q on q.attempt_id = a.id
    join abacus.practice_question_bank b on b.id = q.question_id
    left join abacus.practice_attempt_responses resp
      on resp.attempt_id = q.attempt_id and resp.question_id = q.question_id
  ),
  grouped as (
    select operation_profile,
      count(*)::int as attempted,
      count(*) filter (where is_correct)::int as correct,
      count(*) filter (where not is_correct)::int as incorrect,
      round(100.0 * count(*) filter (where is_correct) / nullif(count(*),0),1) as accuracy
    from question_results
    group by operation_profile
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'operation', operation_profile,
    'attempted', attempted,
    'correct', correct,
    'incorrect', incorrect,
    'accuracy', accuracy
  ) order by accuracy asc, operation_profile), '[]'::jsonb)
  from grouped;
$function$;
revoke all on function abacus.participant_practice_weak_areas(uuid) from public, anon, authenticated;
grant execute on function abacus.participant_practice_weak_areas(uuid) to service_role;
