-- Human-readable participant registration IDs generated from the participant name.
create sequence if not exists abacus.registration_public_id_seq;

alter table abacus.registrations
  add column if not exists public_registration_id text;

create or replace function abacus.set_registration_public_id()
returns trigger
language plpgsql
set search_path = pg_catalog, abacus
as $$
declare
  v_name text;
  v_number bigint;
begin
  if new.public_registration_id is null or btrim(new.public_registration_id) = '' then
    v_name := upper(regexp_replace(btrim(coalesce(new.student_display_name, 'PARTICIPANT')), '[^[:alnum:]]+', '-', 'g'));
    v_name := trim(both '-' from v_name);
    if v_name = '' then v_name := 'PARTICIPANT'; end if;
    v_number := nextval('abacus.registration_public_id_seq');
    new.public_registration_id := 'VATTAMS-2027-' || left(v_name, 40) || '-' || lpad(v_number::text, 6, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists registrations_set_public_id on abacus.registrations;
create trigger registrations_set_public_id
before insert on abacus.registrations
for each row execute function abacus.set_registration_public_id();

update abacus.registrations
set public_registration_id = 'VATTAMS-2027-' ||
  left(trim(both '-' from upper(regexp_replace(btrim(coalesce(student_display_name, 'PARTICIPANT')), '[^[:alnum:]]+', '-', 'g'))), 40)
  || '-' || lpad(nextval('abacus.registration_public_id_seq')::text, 6, '0')
where public_registration_id is null;

create unique index if not exists registrations_public_registration_id_key
  on abacus.registrations(public_registration_id);
