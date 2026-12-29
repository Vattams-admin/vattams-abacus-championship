-- Harden result moderation RPCs against null or revoked staff identities.
begin;
CREATE OR REPLACE FUNCTION abacus.admin_list_result_candidates(p_actor_user_id uuid, p_competition_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'abacus'
AS $function$
declare
  v_role text;
  v_result jsonb;
begin
  if p_actor_user_id is null or p_competition_id is null then
    raise exception 'Staff and competition are required' using errcode='22023';
  end if;
  v_role := public.abacus_get_active_staff_role(p_actor_user_id);
  if coalesce(v_role,'') not in ('super_admin','competition_admin','reviewer') then
    raise exception 'Result review permission required' using errcode='42501';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'attempt_id',a.id,
    'registration_id',r.id,
    'public_registration_id',r.public_registration_id,
    'student_display_name',r.student_display_name,
    'age_group_id',g.id,
    'age_group_label',g.label,
    'attempt_status',a.status,
    'score',a.final_score,
    'submitted_at',a.submitted_at,
    'publication_id',rp.id,
    'result_status',rp.result_status,
    'published_score',rp.published_score,
    'rank_position',rp.rank_position,
    'published_at',rp.published_at
  ) order by g.label, a.submitted_at, r.student_display_name), '[]'::jsonb)
  into v_result
  from abacus.exam_attempts a
  join abacus.registrations r on r.id=a.registration_id
  join abacus.age_groups g on g.id=a.age_group_id and g.competition_id=a.competition_id
  left join abacus.result_publications rp on rp.attempt_id=a.id
  where a.competition_id=p_competition_id
    and a.status in ('scored','approved','under_review')
    and a.final_score is not null
    and r.eligibility_status='approved'
    and r.registration_status='confirmed';

  return v_result;
end;
$function$
;

CREATE OR REPLACE FUNCTION abacus.admin_publish_results(p_actor_user_id uuid, p_competition_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'abacus'
AS $function$
declare
  v_role text;
  v_count integer;
  v_age_groups integer;
  v_now timestamptz := clock_timestamp();
begin
  if p_actor_user_id is null or p_competition_id is null then
    raise exception 'Staff and competition are required' using errcode='22023';
  end if;
  v_role := public.abacus_get_active_staff_role(p_actor_user_id);
  if coalesce(v_role,'') not in ('super_admin','competition_admin') then
    raise exception 'Only Competition Admin or Super Admin can publish results' using errcode='42501';
  end if;

  perform 1 from abacus.competitions where id=p_competition_id for update;
  if not found then raise exception 'Competition not found' using errcode='P0002'; end if;

  with ranked as (
    select rp.id,
      rank() over (
        partition by r.age_group_id
        order by rp.published_score desc
      )::integer as computed_rank
    from abacus.result_publications rp
    join abacus.registrations r on r.id=rp.registration_id
    join abacus.exam_attempts a on a.id=rp.attempt_id
    where rp.competition_id=p_competition_id
      and rp.result_status in ('approved','corrected')
      and a.status='approved'
      and r.eligibility_status='approved'
      and r.registration_status='confirmed'
  ), updated as (
    update abacus.result_publications rp set
      rank_position=ranked.computed_rank,
      published_at=coalesce(rp.published_at,v_now)
    from ranked
    where rp.id=ranked.id
    returning rp.id,rp.registration_id
  )
  select count(*)::integer,count(distinct r.age_group_id)::integer
    into v_count,v_age_groups
  from updated u join abacus.registrations r on r.id=u.registration_id;

  if v_count=0 then
    raise exception 'No approved results are ready to publish' using errcode='55000';
  end if;

  insert into abacus.audit_events(actor_user_id,actor_kind,action,entity_type,entity_id,metadata)
  values(p_actor_user_id,'staff','results_published','competition',p_competition_id::text,
    jsonb_build_object('published_result_count',v_count,'age_group_count',v_age_groups));

  return jsonb_build_object('ok',true,'published_count',v_count,
    'age_group_count',v_age_groups,'published_at',v_now,'ranking_method','competition_rank_ties_share_rank');
end;
$function$
;

CREATE OR REPLACE FUNCTION abacus.admin_review_result(p_actor_user_id uuid, p_attempt_id uuid, p_decision text, p_reason text DEFAULT NULL::text, p_corrected_score numeric DEFAULT NULL::numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'abacus'
AS $function$
declare
  v_role text;
  v_attempt abacus.exam_attempts%rowtype;
  v_registration abacus.registrations%rowtype;
  v_publication abacus.result_publications%rowtype;
  v_status text;
  v_score numeric(9,2);
  v_before jsonb;
  v_after jsonb;
  v_now timestamptz := clock_timestamp();
begin
  if p_actor_user_id is null or p_attempt_id is null
     or p_decision not in ('approve','withhold','correct','revoke')
     or (p_reason is not null and length(p_reason)>1000)
     or (p_decision in ('withhold','correct','revoke') and length(trim(coalesce(p_reason,'')))<5)
     or (p_decision='correct' and (p_corrected_score is null or p_corrected_score<0))
     or (p_decision<>'correct' and p_corrected_score is not null) then
    raise exception 'Invalid result review request' using errcode='22023';
  end if;

  v_role := public.abacus_get_active_staff_role(p_actor_user_id);
  if coalesce(v_role,'') not in ('super_admin','competition_admin') then
    raise exception 'Only Competition Admin or Super Admin can moderate results' using errcode='42501';
  end if;

  select * into v_attempt from abacus.exam_attempts
    where id=p_attempt_id for update;
  if not found or v_attempt.status not in ('scored','approved','under_review') then
    raise exception 'Scored exam attempt not found or not reviewable' using errcode='P0002';
  end if;
  select * into v_registration from abacus.registrations
    where id=v_attempt.registration_id and competition_id=v_attempt.competition_id for share;
  if not found or v_registration.eligibility_status<>'approved'
     or v_registration.registration_status<>'confirmed' then
    raise exception 'Participant registration is not eligible for result publication' using errcode='42501';
  end if;

  select * into v_publication from abacus.result_publications
    where attempt_id=v_attempt.id for update;
  v_before := case when found then jsonb_build_object(
    'result_status',v_publication.result_status,
    'published_score',v_publication.published_score,
    'rank_position',v_publication.rank_position,
    'published_at',v_publication.published_at
  ) else jsonb_build_object('result_status',null,'published_score',null,'rank_position',null,'published_at',null) end;

  v_status := case p_decision
    when 'approve' then 'approved'
    when 'withhold' then 'withheld'
    when 'correct' then 'corrected'
    else 'revoked'
  end;
  v_score := case when p_decision='correct' then p_corrected_score else v_attempt.final_score end;

  if v_publication.id is null then
    insert into abacus.result_publications(
      competition_id,registration_id,attempt_id,published_score,
      rank_position,result_status,approved_by,approved_at,published_at
    ) values (
      v_attempt.competition_id,v_attempt.registration_id,v_attempt.id,v_score,
      null,v_status,p_actor_user_id,v_now,null
    ) returning * into v_publication;
  else
    update abacus.result_publications set
      published_score=v_score,
      rank_position=null,
      result_status=v_status,
      approved_by=p_actor_user_id,
      approved_at=v_now,
      published_at=null
    where id=v_publication.id returning * into v_publication;
  end if;

  if p_decision in ('approve','correct') then
    update abacus.exam_attempts set status='approved' where id=v_attempt.id;
  elsif p_decision='withhold' then
    update abacus.exam_attempts set status='under_review' where id=v_attempt.id;
  end if;

  if p_decision in ('correct','revoke') then
    update abacus.certificates set
      revoked_at=coalesce(revoked_at,v_now),
      revocation_reason=left(coalesce(nullif(trim(p_reason),''),'Result changed by authorised admin'),500)
    where publication_id=v_publication.id and revoked_at is null;
  end if;

  v_after := jsonb_build_object(
    'result_status',v_publication.result_status,
    'published_score',v_publication.published_score,
    'rank_position',v_publication.rank_position,
    'published_at',v_publication.published_at
  );
  insert into abacus.audit_events(actor_user_id,actor_kind,action,entity_type,entity_id,metadata)
  values(p_actor_user_id,'staff','result_'||p_decision,'exam_attempt',v_attempt.id::text,
    jsonb_build_object('reason',nullif(trim(coalesce(p_reason,'')),''),'before',v_before,'after',v_after));

  return jsonb_build_object('ok',true,'publication_id',v_publication.id,
    'result_status',v_publication.result_status,'published_score',v_publication.published_score,
    'published_at',v_publication.published_at);
end;
$function$
;
commit;
