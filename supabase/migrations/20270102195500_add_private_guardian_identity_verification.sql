create table if not exists abacus.registration_identity_documents (
  registration_id uuid primary key references abacus.registrations(id) on delete cascade,
  guardian_user_id uuid not null references auth.users(id),
  document_kind text not null check (document_kind in ('guardian_government_id','child_birth_certificate','child_school_id')),
  object_path text not null unique,
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png')),
  file_size_bytes bigint not null check (file_size_bytes between 1 and 5242880),
  document_sha256 text not null check (document_sha256 ~ '^[0-9a-f]{64}$'),
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  submitted_at timestamptz not null default now(),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  review_note text check (review_note is null or char_length(review_note)<=1000),
  constraint registration_identity_review_consistency check (
    (status='pending' and reviewed_by is null and reviewed_at is null)
    or (status in ('verified','rejected') and reviewed_by is not null and reviewed_at is not null)
  )
);
alter table abacus.registration_identity_documents enable row level security;
revoke all on abacus.registration_identity_documents from public, anon, authenticated;
grant all on abacus.registration_identity_documents to service_role;

create index if not exists registration_identity_documents_guardian_idx
  on abacus.registration_identity_documents(guardian_user_id,status);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('abacus-guardian-verification','abacus-guardian-verification',false,5242880,
  array['application/pdf','image/jpeg','image/png'])
on conflict(id) do update set
  public=false,file_size_limit=5242880,
  allowed_mime_types=array['application/pdf','image/jpeg','image/png'];

create or replace function abacus.admin_review_registration(
  p_registration_id uuid,p_actor_user_id uuid,p_decision text,p_note text default null
) returns jsonb
language plpgsql security definer
set search_path to 'pg_catalog','abacus'
as $function$
declare
  v_registration abacus.registrations%rowtype;
  v_document_status text;
begin
  if p_actor_user_id is null or p_decision not in ('approved','rejected','needs_information') then
    raise exception 'Invalid review request' using errcode='22023';
  end if;
  select * into v_registration from abacus.registrations where id=p_registration_id for update;
  if not found then raise exception 'Registration not found' using errcode='P0002'; end if;
  if v_registration.registration_status <> 'submitted' then
    raise exception 'Only submitted registrations can be reviewed' using errcode='55000';
  end if;
  select status into v_document_status
  from abacus.registration_identity_documents where registration_id=p_registration_id;
  if p_decision='approved' and v_document_status is distinct from 'verified' then
    raise exception 'Identity document must be uploaded and verified by Admin before eligibility approval' using errcode='55000';
  end if;
  update abacus.registrations set eligibility_status=p_decision,
    registration_status=case when p_decision='approved' then 'confirmed' else registration_status end,
    reviewed_by=p_actor_user_id,reviewed_at=now(),review_note=left(p_note,1000),updated_at=now()
  where id=p_registration_id;
  insert into abacus.audit_events(actor_user_id,actor_kind,action,entity_type,entity_id,metadata)
  values(p_actor_user_id,'staff','registration_eligibility_'||p_decision,'registration',p_registration_id::text,
    jsonb_build_object('competition_id',v_registration.competition_id,'age_group_id',v_registration.age_group_id,
      'identity_document_status',v_document_status));
  return jsonb_build_object('registration_id',p_registration_id,'eligibility_status',p_decision);
end;
$function$;

revoke all on function abacus.admin_review_registration(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function abacus.admin_review_registration(uuid,uuid,text,text) to service_role;
