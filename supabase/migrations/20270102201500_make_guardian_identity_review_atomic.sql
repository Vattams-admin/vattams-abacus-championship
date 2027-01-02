create or replace function abacus.admin_review_registration_identity_document(
  p_registration_id uuid,
  p_actor_user_id uuid,
  p_decision text,
  p_note text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = abacus, pg_temp
as $$
declare
  v_document_kind text;
begin
  if p_decision not in ('verified', 'rejected') then
    raise exception 'Invalid identity document decision';
  end if;

  update abacus.registration_identity_documents
  set status = p_decision,
      reviewed_by = p_actor_user_id,
      reviewed_at = now(),
      review_note = left(nullif(btrim(p_note), ''), 1000)
  where registration_id = p_registration_id
    and status = 'pending'
  returning document_kind into v_document_kind;

  if not found then
    raise exception 'Identity document not found or already reviewed';
  end if;

  insert into abacus.audit_events (
    actor_user_id, actor_kind, action, entity_type, entity_id, metadata
  ) values (
    p_actor_user_id, 'staff', 'identity_document_' || p_decision,
    'registration', p_registration_id::text,
    jsonb_build_object('document_kind', v_document_kind, 'note', left(nullif(btrim(p_note), ''), 1000))
  );

  return jsonb_build_object('registration_id', p_registration_id, 'status', p_decision);
end;
$$;

revoke all on function abacus.admin_review_registration_identity_document(uuid, uuid, text, text) from public, anon, authenticated;
grant execute on function abacus.admin_review_registration_identity_document(uuid, uuid, text, text) to service_role;
