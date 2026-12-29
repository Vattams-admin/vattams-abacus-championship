-- Reject null moderation decisions in the result review RPC.
begin;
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
  if p_actor_user_id is null or p_attempt_id is null or p_decision is null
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
