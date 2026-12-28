-- Restore a participant's own saved answers when today's practice is resumed.
create or replace function abacus.practice_start_today(p_user_id uuid, p_competition_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'pg_catalog', 'abacus'
as $function$
declare
 v_reg abacus.registrations%rowtype;
 v_attempt abacus.practice_attempts%rowtype;
 v_day date := (clock_timestamp() at time zone 'Asia/Kolkata')::date;
 v_questions jsonb;
 v_saved_answers jsonb;
begin
 if p_user_id is null then raise exception 'Authentication required' using errcode='22023'; end if;
 select * into v_reg from abacus.registrations where competition_id=p_competition_id
 and student_user_id=p_user_id and registration_status='confirmed' and eligibility_status='approved' for update;
 if not found then raise exception 'Approved participant account required' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtext(p_competition_id::text||':'||v_reg.age_group_id::text||':'||v_day::text));
 select * into v_attempt from abacus.practice_attempts where registration_id=v_reg.id and practice_date=v_day;
 if not found then
  insert into abacus.practice_attempts(competition_id,registration_id,age_group_id,practice_date)
  values(p_competition_id,v_reg.id,v_reg.age_group_id,v_day) returning * into v_attempt;
  with chosen as (
   select q.id,q.question_payload,k.correct_answer
   from abacus.practice_question_bank q join abacus.practice_question_keys k on k.question_id=q.id
   where q.competition_id=p_competition_id and q.age_group_id=v_reg.age_group_id
    and q.content_version='PRACTICE-GEN-1'
    and not exists(select 1 from abacus.practice_question_assignments a
      join abacus.practice_question_bank used on used.id=a.question_id
      where a.competition_id=p_competition_id and a.age_group_id=v_reg.age_group_id
      and a.assignment_date=v_day
      and used.question_payload->>'question'=q.question_payload->>'question')
   order by md5(q.id::text||v_reg.id::text||v_day::text) limit 10
  ), assigned as (
   insert into abacus.practice_question_assignments(competition_id,age_group_id,registration_id,assignment_date,question_id,sequence_no)
   select p_competition_id,v_reg.age_group_id,v_reg.id,v_day,id,row_number() over(order by id) from chosen
   returning question_id,sequence_no
  )
  insert into abacus.practice_attempt_questions(attempt_id,question_id,sequence_no,question_payload,correct_answer)
  select v_attempt.id,c.id,a.sequence_no,c.question_payload,c.correct_answer from chosen c join assigned a on a.question_id=c.id;
  if (select count(*) from abacus.practice_attempt_questions where attempt_id=v_attempt.id)<>10 then
   raise exception 'Daily unique practice pool is temporarily exhausted' using errcode='55000';
  end if;
 end if;
 select jsonb_agg(jsonb_build_object('question_id',question_id,'sequence_no',sequence_no,
 'question',abacus.public_question_payload(question_payload)) order by sequence_no)
 into v_questions from abacus.practice_attempt_questions where attempt_id=v_attempt.id;
 select coalesce(jsonb_object_agg(question_id::text,response_payload #>> '{}'),'{}'::jsonb)
 into v_saved_answers from abacus.practice_attempt_responses where attempt_id=v_attempt.id;
 return jsonb_build_object('attempt_id',v_attempt.id,'practice_date',v_day,'status',v_attempt.status,
 'score',v_attempt.score,'total_marks',10,'saved_answers',v_saved_answers,
 'questions',coalesce(v_questions,'[]'::jsonb));
end
$function$;
