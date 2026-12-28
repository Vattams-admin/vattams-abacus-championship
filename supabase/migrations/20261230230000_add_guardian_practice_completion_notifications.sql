alter table abacus.notifications drop constraint if exists notifications_category_check;
alter table abacus.notifications add constraint notifications_category_check
  check (category = any (array['registration','payment','consent','eligibility','batch','exam','hall_ticket','results','practice','system']));

create or replace function abacus.notify_guardian_practice_completed()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, abacus
as $$
declare
  v_guardian_user_id uuid;
  v_public_registration_id text;
begin
  if new.status <> 'submitted' or old.status = 'submitted' then
    return new;
  end if;

  select r.guardian_user_id, r.public_registration_id
    into v_guardian_user_id, v_public_registration_id
  from abacus.registrations r
  where r.id = new.registration_id
    and r.registration_status = 'confirmed'
    and r.eligibility_status = 'approved';

  if v_guardian_user_id is null then
    return new;
  end if;

  insert into abacus.notifications
    (recipient_user_id, category, title, body, target_path, dedupe_key)
  values
    (v_guardian_user_id, 'practice',
     'Daily practice completed',
     'Your child completed today’s VATTAMS Abacus practice' ||
       case when v_public_registration_id is not null
         then ' (' || v_public_registration_id || ').'
         else '.'
       end,
     '/?section=account',
     'practice-completed:' || new.id::text)
  on conflict (recipient_user_id, dedupe_key) do nothing;

  return new;
end;
$$;

revoke all on function abacus.notify_guardian_practice_completed() from public, anon, authenticated;

drop trigger if exists trg_guardian_practice_completed on abacus.practice_attempts;
create trigger trg_guardian_practice_completed
after update of status on abacus.practice_attempts
for each row
when (new.status = 'submitted' and old.status is distinct from new.status)
execute function abacus.notify_guardian_practice_completed();
