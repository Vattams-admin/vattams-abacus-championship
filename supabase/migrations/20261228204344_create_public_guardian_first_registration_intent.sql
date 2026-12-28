create or replace function abacus.abacus_create_guardian_registration_intent(
  p_competition_slug text,p_guardian_email text,p_guardian_whatsapp_phone text,p_token_hash text
) returns jsonb
language plpgsql security definer
set search_path to 'pg_catalog','abacus'
as $$
declare
  v_comp abacus.competitions%rowtype;
  v_intent abacus.registration_intents%rowtype;
  v_email text := lower(btrim(coalesce(p_guardian_email,'')));
  v_phone text := regexp_replace(coalesce(p_guardian_whatsapp_phone,''),'\\D','','g');
begin
  if p_competition_slug is null or length(btrim(p_competition_slug)) not between 2 and 80
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or length(v_email)>254
     or v_phone !~ '^[6-9][0-9]{9}$'
     or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid Guardian registration request' using errcode='22023';
  end if;
  select * into v_comp from abacus.competitions where slug=btrim(p_competition_slug) for share;
  if not found or v_comp.status <> 'registration_open'
     or (v_comp.registration_opens_at is not null and now()<v_comp.registration_opens_at)
     or (v_comp.registration_closes_at is not null and now()>=v_comp.registration_closes_at) then
    raise exception 'Competition registration is not currently open' using errcode='55000';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(v_comp.id::text||':'||v_email,73));
  select * into v_intent from abacus.registration_intents
    where competition_id=v_comp.id and guardian_email=v_email and status='awaiting_guardian'
      and expires_at>now()
    order by created_at desc limit 1 for update;
  if found then
    update abacus.registration_intents set guardian_consent_token_hash=p_token_hash,
      guardian_whatsapp_phone=v_phone,expires_at=now()+interval '24 hours'
      where id=v_intent.id returning * into v_intent;
  else
    insert into abacus.registration_intents(
      competition_id,student_user_id,guardian_email,consent_version,status,preferred_batch_no,
      guardian_consent_token_hash,guardian_whatsapp_phone
    ) values(v_comp.id,null,v_email,v_comp.rules_version,'awaiting_guardian',null,p_token_hash,v_phone)
    returning * into v_intent;
  end if;
  return jsonb_build_object('intent_id',v_intent.id,'consent_version',v_intent.consent_version,
    'expires_at',v_intent.expires_at,'status',v_intent.status);
end;
$$;
revoke all on function abacus.abacus_create_guardian_registration_intent(text,text,text,text) from public,anon,authenticated;
grant execute on function abacus.abacus_create_guardian_registration_intent(text,text,text,text) to service_role;