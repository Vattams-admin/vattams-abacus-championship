-- Fix guardian email validation in the R2 registration-intent RPC.
-- Use a character class for the literal dot to avoid backslash escaping ambiguity.
CREATE OR REPLACE FUNCTION abacus.abacus_create_registration_intent(
  p_competition_slug text,
  p_student_user_id uuid,
  p_guardian_email text,
  p_preferred_batch_no integer
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'abacus'
AS $function$
declare
  v_comp abacus.competitions%rowtype;
  v_intent abacus.registration_intents%rowtype;
  v_email text := lower(btrim(coalesce(p_guardian_email, '')));
begin
  if p_student_user_id is null
     or p_competition_slug is null
     or length(btrim(p_competition_slug)) not between 2 and 80
     or p_preferred_batch_no is null
     or p_preferred_batch_no not between 1 and 6
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
     or length(v_email) > 254 then
    raise exception 'Invalid registration request' using errcode = '22023';
  end if;

  select * into v_comp from abacus.competitions
  where slug = btrim(p_competition_slug) for share;
  if not found then raise exception 'Competition not found' using errcode = 'P0002'; end if;

  if v_comp.status <> 'registration_open'
     or (v_comp.registration_opens_at is not null and now() < v_comp.registration_opens_at)
     or (v_comp.registration_closes_at is not null and now() >= v_comp.registration_closes_at) then
    raise exception 'Competition registration is not currently open' using errcode = '55000';
  end if;

  if not exists (
    select 1 from abacus.competition_batches
    where competition_id = v_comp.id and batch_no = p_preferred_batch_no
  ) then
    raise exception 'Selected competition batch is unavailable' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_comp.id::text || ':' || p_student_user_id::text, 41));

  if exists (
    select 1 from abacus.registrations
    where competition_id = v_comp.id and student_user_id = p_student_user_id
  ) then
    raise exception 'A registration already exists for this participant' using errcode = '23505';
  end if;

  update abacus.registration_intents
  set status = 'expired'
  where competition_id = v_comp.id and student_user_id = p_student_user_id
    and status = 'awaiting_guardian' and expires_at <= now();

  select * into v_intent from abacus.registration_intents
  where competition_id = v_comp.id and student_user_id = p_student_user_id
    and status = 'awaiting_guardian' and expires_at > now()
  order by created_at desc limit 1 for update;

  if found then
    if v_intent.guardian_email <> v_email then
      raise exception 'An active request already exists for a different guardian email. Contact competition support.' using errcode = '23505';
    end if;
    if v_intent.preferred_batch_no is distinct from p_preferred_batch_no then
      update abacus.registration_intents
      set preferred_batch_no = p_preferred_batch_no
      where id = v_intent.id returning * into v_intent;
    end if;
    return jsonb_build_object(
      'intent_id', v_intent.id, 'consent_version', v_intent.consent_version,
      'expires_at', v_intent.expires_at, 'status', v_intent.status,
      'preferred_batch_no', v_intent.preferred_batch_no, 'reused', true
    );
  end if;

  insert into abacus.registration_intents (
    competition_id, student_user_id, guardian_email, consent_version, status, preferred_batch_no
  ) values (
    v_comp.id, p_student_user_id, v_email, v_comp.rules_version, 'awaiting_guardian', p_preferred_batch_no
  ) returning * into v_intent;

  return jsonb_build_object(
    'intent_id', v_intent.id, 'consent_version', v_intent.consent_version,
    'expires_at', v_intent.expires_at, 'status', v_intent.status,
    'preferred_batch_no', v_intent.preferred_batch_no, 'reused', false
  );
end;
$function$;
