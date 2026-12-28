-- Route the four-argument registration intent call through public PostgREST
-- to the hardened implementation in the private abacus schema.
create or replace function public.abacus_create_registration_intent(
  p_competition_slug text,
  p_student_user_id uuid,
  p_guardian_email text,
  p_preferred_batch_no integer
)
returns jsonb
language sql
security invoker
set search_path = pg_catalog
as $function$
  select abacus.abacus_create_registration_intent(
    p_competition_slug,
    p_student_user_id,
    p_guardian_email,
    p_preferred_batch_no
  );
$function$;

revoke all on function public.abacus_create_registration_intent(text, uuid, text, integer)
  from public, anon, authenticated;
grant execute on function public.abacus_create_registration_intent(text, uuid, text, integer)
  to service_role;

notify pgrst, 'reload schema';
