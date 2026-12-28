create or replace function abacus.confirm_guardian_registration(
  p_intent_id uuid, p_guardian_user_id uuid, p_guardian_email text,
  p_student_display_name text, p_date_of_birth date
) returns jsonb
language plpgsql security definer
set search_path to 'pg_catalog','abacus'
as $$
declare
  v_intent abacus.registration_intents%rowtype;
  v_comp abacus.competitions%rowtype;
  v_age_months integer;
  v_age_group_id uuid;
  v_age_group_count integer;
  v_registration_id uuid;
  v_now timestamptz := now();
begin
  if p_guardian_user_id is null or p_student_display_name is null
     or length(btrim(p_student_display_name)) not between 2 and 120 or p_date_of_birth is null then
    raise exception 'Participant name and date of birth are required' using errcode='22023';
  end if;
  select * into v_intent from abacus.registration_intents where id=p_intent_id for update;
  if not found or v_intent.status <> 'awaiting_guardian' then
    raise exception 'Registration request is not awaiting Guardian consent' using errcode='P0001';
  end if;
  if v_intent.expires_at <= v_now then
    update abacus.registration_intents set status='expired' where id=v_intent.id;
    raise exception 'Registration request has expired' using errcode='P0001';
  end if;
  if v_intent.guardian_user_id is distinct from p_guardian_user_id
     or lower(btrim(p_guardian_email)) <> v_intent.guardian_email then
    raise exception 'Signed-in Guardian does not match this request' using errcode='42501';
  end if;
  select * into v_comp from abacus.competitions where id=v_intent.competition_id for share;
  if not found or v_comp.status <> 'registration_open'
     or (v_comp.registration_opens_at is not null and v_now < v_comp.registration_opens_at)
     or (v_comp.registration_closes_at is not null and v_now >= v_comp.registration_closes_at)
     or v_comp.age_cutoff_date is null or v_comp.rules_version <> v_intent.consent_version then
    raise exception 'Competition registration or consent rules are not currently valid' using errcode='P0001';
  end if;
  if p_date_of_birth >= v_comp.age_cutoff_date then
    raise exception 'Date of birth is not eligible' using errcode='22007';
  end if;
  v_age_months := ((extract(year from v_comp.age_cutoff_date)::integer-extract(year from p_date_of_birth)::integer)*12)
    +(extract(month from v_comp.age_cutoff_date)::integer-extract(month from p_date_of_birth)::integer)
    - case when extract(day from v_comp.age_cutoff_date)<extract(day from p_date_of_birth) then 1 else 0 end;
  select count(*),(array_agg(id order by min_age_months,max_age_months))[1]
    into v_age_group_count,v_age_group_id from abacus.age_groups
    where competition_id=v_comp.id and v_age_months between min_age_months and max_age_months;
  if v_age_group_count <> 1 then
    raise exception 'Exactly one eligible age group must be configured' using errcode='22023';
  end if;
  insert into abacus.registrations(
    competition_id,age_group_id,student_user_id,guardian_user_id,student_display_name,date_of_birth,
    guardian_consent_at,consent_version,eligibility_status,registration_status,batch_no
  ) values (
    v_comp.id,v_age_group_id,null,p_guardian_user_id,btrim(p_student_display_name),p_date_of_birth,
    v_now,v_intent.consent_version,'pending','submitted',null
  ) returning id into v_registration_id;
  update abacus.registration_intents set status='consent_given',guardian_user_id=p_guardian_user_id,
    confirmed_at=v_now,registration_id=v_registration_id,student_display_name=btrim(p_student_display_name),
    date_of_birth=p_date_of_birth,preferred_batch_no=null,guardian_consent_token_hash=null
    where id=v_intent.id;
  insert into abacus.audit_events(actor_user_id,actor_kind,action,entity_type,entity_id,metadata)
  values(p_guardian_user_id,'guardian','guardian_consent_confirmed','registration',v_registration_id::text,
    jsonb_build_object('competition_id',v_comp.id,'consent_version',v_intent.consent_version,
      'participant_account_created',false,'batch_allocated',false));
  return jsonb_build_object('registration_id',v_registration_id,'status','consent_given',
    'eligibility_status','pending','participant_account_created',false,'batch_allocated',false);
end;
$$;

create or replace function abacus.confirm_guardian_registration_by_token(
  p_token_hash text,p_student_display_name text,p_date_of_birth date
) returns jsonb
language plpgsql security definer
set search_path to 'pg_catalog','abacus'
as $$
declare
  v_intent abacus.registration_intents%rowtype;
  v_comp abacus.competitions%rowtype;
  v_age_months integer;
  v_age_group_id uuid;
  v_age_group_count integer;
  v_registration_id uuid;
  v_guardian_user_id uuid;
  v_now timestamptz := now();
begin
  if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$'
     or p_student_display_name is null or length(btrim(p_student_display_name)) not between 2 and 120
     or p_date_of_birth is null then
    raise exception 'Invalid Guardian consent details' using errcode='22023';
  end if;
  select * into v_intent from abacus.registration_intents
    where guardian_consent_token_hash=lower(p_token_hash) for update;
  if not found or v_intent.status <> 'awaiting_guardian' then
    raise exception 'Guardian link is invalid or already used' using errcode='42501';
  end if;
  if v_intent.expires_at <= v_now then
    update abacus.registration_intents set status='expired',guardian_consent_token_hash=null where id=v_intent.id;
    raise exception 'Guardian link has expired' using errcode='P0001';
  end if;
  select la.user_id into v_guardian_user_id from abacus.login_accounts la
    where la.user_id=v_intent.guardian_user_id and la.account_type='guardian'
      and la.is_active is true and lower(btrim(la.contact_email))=lower(btrim(v_intent.guardian_email));
  if not found then raise exception 'Linked Guardian account is unavailable' using errcode='42501'; end if;
  select * into v_comp from abacus.competitions where id=v_intent.competition_id for share;
  if not found or v_comp.status <> 'registration_open'
     or (v_comp.registration_opens_at is not null and v_now < v_comp.registration_opens_at)
     or (v_comp.registration_closes_at is not null and v_now >= v_comp.registration_closes_at)
     or v_comp.age_cutoff_date is null or v_comp.rules_version <> v_intent.consent_version then
    raise exception 'Competition registration or consent rules are not currently valid' using errcode='P0001';
  end if;
  if p_date_of_birth >= v_comp.age_cutoff_date then
    raise exception 'Date of birth is not eligible' using errcode='22007';
  end if;
  v_age_months := ((extract(year from v_comp.age_cutoff_date)::integer-extract(year from p_date_of_birth)::integer)*12)
    +(extract(month from v_comp.age_cutoff_date)::integer-extract(month from p_date_of_birth)::integer)
    - case when extract(day from v_comp.age_cutoff_date)<extract(day from p_date_of_birth) then 1 else 0 end;
  select count(*),(array_agg(id order by min_age_months,max_age_months))[1]
    into v_age_group_count,v_age_group_id from abacus.age_groups
    where competition_id=v_comp.id and v_age_months between min_age_months and max_age_months;
  if v_age_group_count <> 1 then
    raise exception 'Exactly one eligible age group must be configured' using errcode='22023';
  end if;
  insert into abacus.registrations(
    competition_id,age_group_id,student_user_id,guardian_user_id,student_display_name,date_of_birth,
    guardian_consent_at,consent_version,eligibility_status,registration_status,batch_no
  ) values (
    v_comp.id,v_age_group_id,null,v_guardian_user_id,btrim(p_student_display_name),p_date_of_birth,
    v_now,v_intent.consent_version,'pending','submitted',null
  ) returning id into v_registration_id;
  update abacus.registration_intents set status='consent_given',guardian_user_id=v_guardian_user_id,
    confirmed_at=v_now,registration_id=v_registration_id,student_display_name=btrim(p_student_display_name),
    date_of_birth=p_date_of_birth,preferred_batch_no=null,guardian_consent_token_hash=null
    where id=v_intent.id;
  insert into abacus.audit_events(actor_user_id,actor_kind,action,entity_type,entity_id,metadata)
  values(null,'guardian_link','guardian_consent_confirmed','registration',v_registration_id::text,
    jsonb_build_object('competition_id',v_comp.id,'consent_version',v_intent.consent_version,
      'participant_account_created',false,'batch_allocated',false,'consent_method','single_use_token'));
  return jsonb_build_object('registration_id',v_registration_id,'status','consent_given',
    'eligibility_status','pending','participant_account_created',false,'batch_allocated',false);
end;
$$;