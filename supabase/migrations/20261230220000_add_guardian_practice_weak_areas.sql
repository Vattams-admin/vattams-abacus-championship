create or replace function abacus.guardian_practice_weak_areas(p_guardian_user_id uuid)
returns jsonb
language sql
security definer
set search_path = pg_catalog, abacus
as $function$
  with guardian_regs as (
    select r.id
    from abacus.registrations r
    where r.guardian_user_id = p_guardian_user_id
      and r.registration_status = 'confirmed'
      and r.eligibility_status = 'approved'
  ),
  results as (
    select gr.id as registration_id, b.operation_profile,
      (resp.response_payload #>> '{}') = (q.correct_answer #>> '{}') as is_correct
    from guardian_regs gr
    join abacus.practice_attempts a on a.registration_id = gr.id and a.status = 'submitted'
    join abacus.practice_attempt_questions q on q.attempt_id = a.id
    join abacus.practice_question_bank b on b.id = q.question_id
    left join abacus.practice_attempt_responses resp
      on resp.attempt_id = q.attempt_id and resp.question_id = q.question_id
  ),
  grouped as (
    select registration_id, operation_profile,
      count(*)::int as attempted,
      count(*) filter (where is_correct is true)::int as correct,
      count(*) filter (where is_correct is not true)::int as incorrect,
      round(100.0 * count(*) filter (where is_correct is true) / nullif(count(*),0),1) as accuracy
    from results
    group by registration_id, operation_profile
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'registration_id', registration_id,
    'operation', operation_profile,
    'attempted', attempted,
    'correct', correct,
    'incorrect', incorrect,
    'accuracy', accuracy
  ) order by registration_id, accuracy asc, operation_profile), '[]'::jsonb)
  from grouped;
$function$;
revoke all on function abacus.guardian_practice_weak_areas(uuid) from public, anon, authenticated;
grant execute on function abacus.guardian_practice_weak_areas(uuid) to service_role;