-- Return an age-group-derived daily practice timer that survives refresh/resume.
do $block$
declare
  v_definition text;
  v_old text := $$return jsonb_build_object('attempt_id',v_attempt.id,'practice_date',v_day,'status',v_attempt.status,
 'score',v_attempt.score,'total_marks',10,'saved_answers',v_saved_answers,
 'questions',coalesce(v_questions,'[]'::jsonb));$$;
  v_new text := $$return jsonb_build_object('attempt_id',v_attempt.id,'practice_date',v_day,'status',v_attempt.status,
 'score',v_attempt.score,'total_marks',10,'saved_answers',v_saved_answers,
 'question_seconds',coalesce((select greatest(1,ag.duration_seconds / nullif(ag.question_count,0)) from abacus.age_groups ag where ag.id=v_reg.age_group_id),30),
 'remaining_seconds',greatest(0,coalesce((select (ag.duration_seconds / nullif(ag.question_count,0))*10 from abacus.age_groups ag where ag.id=v_reg.age_group_id),300)-extract(epoch from (clock_timestamp()-v_attempt.started_at))::integer),
 'questions',coalesce(v_questions,'[]'::jsonb));$$;
begin
 select pg_get_functiondef('abacus.practice_start_today(uuid,uuid)'::regprocedure) into v_definition;
 if position(v_old in v_definition)=0 then raise exception 'Expected return block not found; no change applied'; end if;
 execute replace(v_definition,v_old,v_new);
end
$block$;
