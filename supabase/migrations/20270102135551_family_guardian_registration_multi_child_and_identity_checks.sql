CREATE OR REPLACE FUNCTION abacus.abacus_create_guardian_registration_intent(p_competition_slug text, p_guardian_email text, p_guardian_whatsapp_phone text, p_token_hash text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'abacus'
AS $function$
declare
  v_comp abacus.competitions%rowtype;
  v_intent abacus.registration_intents%rowtype;
  v_email text := lower(btrim(coalesce(p_guardian_email,'')));
  v_phone text := regexp_replace(coalesce(p_guardian_whatsapp_phone,''),'\\D','','g');
begin
  if p_competition_slug is null or length(btrim(p_competition_slug)) not between 2 and 80
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or length(v_email)>254
     or v_phone !~ '^[6-9][0-9]{9}$'
     or p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid Guardian registration request' using errcode='22023';
  end if;
  select * into v_comp from abacus.competitions where slug=btrim(p_competition_slug) for share;
  if not found or v_comp.status <> 'registration_open'
     or (v_comp.registration_opens_at is not null and now()<v_comp.registration_opens_at)
     or (v_comp.registration_closes_at is not null and now()>=v_comp.registration_closes_at) then
    raise exception 'Competition registration is not currently open' using errcode='55000';
  end if;

  -- Each submission gets its own independent consent token and intent.
  -- Never rotate/overwrite another child's pending Guardian link.
  perform pg_advisory_xact_lock(hashtextextended(v_comp.id::text||':'||v_email,73));
  insert into abacus.registration_intents(
    competition_id,student_user_id,guardian_email,consent_version,status,preferred_batch_no,
    guardian_consent_token_hash,guardian_whatsapp_phone
  ) values (
    v_comp.id,null,v_email,v_comp.rules_version,'awaiting_guardian',null,
    lower(p_token_hash),v_phone
  ) returning * into v_intent;

  return jsonb_build_object(
    'intent_id',v_intent.id,
    'consent_version',v_intent.consent_version,
    'expires_at',v_intent.expires_at,
    'status',v_intent.status
  );
end;
$function$
;

CREATE OR REPLACE FUNCTION abacus.confirm_guardian_registration_by_token(p_token_hash text, p_student_display_name text, p_date_of_birth date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'abacus', 'extensions'
AS $function$
declare
  v_intent abacus.registration_intents%rowtype;
  v_comp abacus.competitions%rowtype;
  v_age_months integer;
  v_age_group_id uuid;
  v_age_group_count integer;
  v_registration_id uuid;
  v_guardian_user_id uuid;
  v_normalized_name text;
  v_now timestamptz := now();
begin
  v_normalized_name := regexp_replace(lower(btrim(coalesce(p_student_display_name,''))), '[^[:alnum:]]', '', 'g');
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$'
     or p_student_display_name is null or length(btrim(p_student_display_name)) not between 2 and 120
     or length(v_normalized_name) < 2
     or p_date_of_birth is null then
    raise exception 'Enter a valid child full name (initials are accepted) and date of birth' using errcode='22023';
  end if;

  select * into v_intent
  from abacus.registration_intents
  where guardian_consent_token_hash = lower(p_token_hash)
  for update;

  if not found then raise exception 'This Guardian link is invalid or has already been used' using errcode='42501'; end if;
  if v_intent.status <> 'awaiting_guardian' then
    raise exception 'Registration request is no longer awaiting consent' using errcode='P0001';
  end if;
  if v_intent.expires_at <= v_now then
    update abacus.registration_intents
      set status = 'expired', guardian_consent_token_hash = null
      where id = v_intent.id;
    raise exception 'Guardian link has expired. Ask the participant to create a new request' using errcode='P0001';
  end if;

  select la.user_id into v_guardian_user_id
  from abacus.login_accounts la
  where la.user_id = v_intent.guardian_user_id
    and la.account_type = 'guardian'
    and la.is_active is true
    and lower(btrim(la.contact_email)) = lower(btrim(v_intent.guardian_email));
  if not found then
    raise exception 'The linked Guardian account is unavailable or does not match this consent request. Contact competition support.' using errcode='42501';
  end if;

  select * into v_comp from abacus.competitions where id = v_intent.competition_id for share;
  if not found or v_comp.status <> 'registration_open'
     or (v_comp.registration_opens_at is not null and v_now < v_comp.registration_opens_at)
     or (v_comp.registration_closes_at is not null and v_now >= v_comp.registration_closes_at)
     or v_comp.age_cutoff_date is null
     or v_comp.rules_version <> v_intent.consent_version then
    raise exception 'Competition registration or consent rules are not currently valid' using errcode = 'P0001';
  end if;

  if p_date_of_birth >= v_comp.age_cutoff_date then
    raise exception 'Date of birth is not eligible' using errcode = '22007';
  end if;

  v_age_months :=
    ((extract(year from v_comp.age_cutoff_date)::integer - extract(year from p_date_of_birth)::integer) * 12)
    + (extract(month from v_comp.age_cutoff_date)::integer - extract(month from p_date_of_birth)::integer)
    - case when extract(day from v_comp.age_cutoff_date) < extract(day from p_date_of_birth) then 1 else 0 end;

  select count(*), (array_agg(id order by min_age_months, max_age_months))[1]
    into v_age_group_count, v_age_group_id
  from abacus.age_groups
  where competition_id = v_comp.id and v_age_months between min_age_months and max_age_months;

  if v_age_group_count <> 1 then
    raise exception 'Exactly one eligible age group must be configured for this participant' using errcode = '22023';
  end if;

  -- Serialize checks for the same normalized child name + DOB.
  -- Initial punctuation is ignored, but the initial letter remains part of the identity.
  perform pg_advisory_xact_lock(hashtextextended(
    v_comp.id::text || ':' || v_normalized_name || ':' || p_date_of_birth::text, 913
  ));
  if exists (
    select 1 from abacus.registrations r
    where r.competition_id = v_comp.id
      and r.date_of_birth = p_date_of_birth
      and regexp_replace(lower(btrim(r.student_display_name)), '[^[:alnum:]]', '', 'g') = v_normalized_name
  ) then
    raise exception 'A participant with the same name and date of birth is already registered. Contact competition support for a manual identity check.' using errcode = '23505';
  end if;

  insert into abacus.registrations (
    competition_id, age_group_id, student_user_id, guardian_user_id,
    student_display_name, date_of_birth, guardian_consent_at, consent_version,
    eligibility_status, registration_status, batch_no
  ) values (
    v_comp.id, v_age_group_id, v_intent.student_user_id, v_guardian_user_id,
    btrim(p_student_display_name), p_date_of_birth, v_now, v_intent.consent_version,
    'pending', 'submitted', null
  ) returning id into v_registration_id;

  update abacus.registration_intents
  set status = 'consent_given', guardian_user_id = v_guardian_user_id,
      confirmed_at = v_now, registration_id = v_registration_id,
      student_display_name = btrim(p_student_display_name), date_of_birth = p_date_of_birth,
      guardian_consent_token_hash = null
  where id = v_intent.id;

  insert into abacus.audit_events (
    actor_user_id, actor_kind, action, entity_type, entity_id, metadata
  ) values (
    v_guardian_user_id, 'guardian', 'guardian_consent_confirmed',
    'registration', v_registration_id::text,
    jsonb_build_object(
      'competition_id', v_comp.id,
      'consent_version', v_intent.consent_version,
      'participant_account_created', false,
      'batch_allocated', false,
      'consent_method', 'single_use_token',
      'normalized_name_hash', encode(digest(v_normalized_name, 'sha256'), 'hex')
    )
  );

  return jsonb_build_object(
    'registration_id', v_registration_id,
    'status', 'consent_given',
    'eligibility_status', 'pending',
    'participant_account_created', false,
    'batch_allocated', false
  );
end;
$function$
;

REVOKE ALL ON FUNCTION abacus.abacus_create_guardian_registration_intent(text,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION abacus.abacus_create_guardian_registration_intent(text,text,text,text) TO service_role;
REVOKE ALL ON FUNCTION abacus.confirm_guardian_registration_by_token(text,text,date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION abacus.confirm_guardian_registration_by_token(text,text,date) TO service_role;
