-- Hall ticket issue and attendance check-in workflow.
begin;
create table if not exists abacus.hall_tickets (
 id uuid primary key default gen_random_uuid(), competition_id uuid not null references abacus.competitions(id) on delete restrict,
 registration_id uuid not null unique references abacus.registrations(id) on delete restrict, ticket_number text not null unique,
 issued_by uuid not null references auth.users(id) on delete restrict, issued_at timestamptz not null default now(),
 revoked_at timestamptz, revocation_reason text, created_at timestamptz not null default now(),
 foreign key (competition_id,registration_id) references abacus.registrations(competition_id,id),
 check (revoked_at is null or revoked_at >= issued_at)
);
create index if not exists hall_tickets_competition_issued_idx on abacus.hall_tickets(competition_id,issued_at desc);
create table if not exists abacus.attendance_records (
 id uuid primary key default gen_random_uuid(), competition_id uuid not null references abacus.competitions(id) on delete restrict,
 registration_id uuid not null, ticket_id uuid not null unique references abacus.hall_tickets(id) on delete restrict,
 attendance_status text not null default 'present' check (attendance_status in ('present','late')),
 checkin_method text not null default 'manual' check (checkin_method in ('qr','manual')),
 checked_in_by uuid not null references auth.users(id) on delete restrict, checked_in_at timestamptz not null default now(),
 note text, created_at timestamptz not null default now(),
 foreign key (competition_id,registration_id) references abacus.registrations(competition_id,id)
);
create index if not exists attendance_records_competition_checkin_idx on abacus.attendance_records(competition_id,checked_in_at desc);
alter table abacus.hall_tickets enable row level security;
alter table abacus.attendance_records enable row level security;
revoke all on abacus.hall_tickets,abacus.attendance_records from public,anon,authenticated;
grant all on abacus.hall_tickets,abacus.attendance_records to service_role;

create or replace function abacus.admin_list_hall_ticket_candidates(p_actor_user_id uuid,p_competition_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog,abacus as $$
declare v_role text; v_result jsonb;
begin
 if p_actor_user_id is null or p_competition_id is null then raise exception 'Staff and competition are required' using errcode='22023'; end if;
 v_role:=public.abacus_get_active_staff_role(p_actor_user_id);
 if coalesce(v_role,'') not in ('super_admin','competition_admin','support') then raise exception 'Hall ticket access denied' using errcode='42501'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('registration_id',r.id,'public_registration_id',r.public_registration_id,
 'student_display_name',r.student_display_name,'age_group_label',g.label,'batch_no',r.batch_no,
 'ticket_id',ht.id,'ticket_number',ht.ticket_number,'ticket_issued_at',ht.issued_at,'ticket_revoked_at',ht.revoked_at,
 'attendance_status',ar.attendance_status,'checked_in_at',ar.checked_in_at)
 order by r.batch_no,g.label,r.student_display_name),'[]'::jsonb) into v_result
 from abacus.registrations r join abacus.age_groups g on g.id=r.age_group_id and g.competition_id=r.competition_id
 join abacus.registration_payments pre on pre.registration_id=r.id and pre.competition_id=r.competition_id and pre.payment_stage='prebooking' and pre.status='verified' and pre.amount_inr=399
 join abacus.registration_payments bal on bal.registration_id=r.id and bal.competition_id=r.competition_id and bal.payment_stage='balance' and bal.status='verified' and bal.amount_inr=799
 left join abacus.hall_tickets ht on ht.registration_id=r.id left join abacus.attendance_records ar on ar.ticket_id=ht.id
 where r.competition_id=p_competition_id and r.eligibility_status='approved' and r.registration_status='confirmed' and r.batch_no is not null;
 return v_result;
end; $$;

create or replace function abacus.admin_issue_hall_tickets(p_actor_user_id uuid,p_competition_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog,abacus as $$
declare v_role text; v_count integer; v_now timestamptz:=clock_timestamp();
begin
 if p_actor_user_id is null or p_competition_id is null then raise exception 'Staff and competition are required' using errcode='22023'; end if;
 v_role:=public.abacus_get_active_staff_role(p_actor_user_id);
 if coalesce(v_role,'') not in ('super_admin','competition_admin') then raise exception 'Only Competition Admin or Super Admin can issue hall tickets' using errcode='42501'; end if;
 with inserted as (
  insert into abacus.hall_tickets(competition_id,registration_id,ticket_number,issued_by,issued_at)
  select r.competition_id,r.id,'VATTAMS-R2-'||upper(replace(gen_random_uuid()::text,'-','')),p_actor_user_id,v_now
  from abacus.registrations r where r.competition_id=p_competition_id and r.eligibility_status='approved'
   and r.registration_status='confirmed' and r.batch_no is not null
   and exists(select 1 from abacus.registration_payments p where p.registration_id=r.id and p.competition_id=r.competition_id and p.payment_stage='prebooking' and p.status='verified' and p.amount_inr=399)
   and exists(select 1 from abacus.registration_payments p where p.registration_id=r.id and p.competition_id=r.competition_id and p.payment_stage='balance' and p.status='verified' and p.amount_inr=799)
   and not exists(select 1 from abacus.hall_tickets h where h.registration_id=r.id)
  on conflict(registration_id) do nothing returning id
 ) select count(*)::integer into v_count from inserted;
 insert into abacus.audit_events(actor_user_id,actor_kind,action,entity_type,entity_id,metadata)
 values(p_actor_user_id,'staff','hall_tickets_issued','competition',p_competition_id::text,jsonb_build_object('issued_count',v_count));
 return jsonb_build_object('ok',true,'issued_count',v_count,'issued_at',v_now);
end; $$;

create or replace function abacus.admin_check_in_hall_ticket(p_actor_user_id uuid,p_ticket_number text,p_method text default 'manual')
returns jsonb language plpgsql security definer set search_path=pg_catalog,abacus as $$
declare v_role text; v_ticket abacus.hall_tickets%rowtype; v_registration abacus.registrations%rowtype;
 v_group abacus.age_groups%rowtype; v_existing abacus.attendance_records%rowtype; v_now timestamptz:=clock_timestamp();
begin
 if p_actor_user_id is null or p_ticket_number is null or length(trim(p_ticket_number))<12 or p_method not in ('qr','manual')
 then raise exception 'Invalid hall ticket check-in request' using errcode='22023'; end if;
 v_role:=public.abacus_get_active_staff_role(p_actor_user_id);
 if coalesce(v_role,'') not in ('super_admin','competition_admin','support') then raise exception 'Attendance check-in permission required' using errcode='42501'; end if;
 select * into v_ticket from abacus.hall_tickets where ticket_number=upper(trim(p_ticket_number)) for update;
 if not found or v_ticket.revoked_at is not null then raise exception 'Hall ticket not found or revoked' using errcode='P0002'; end if;
 select * into v_registration from abacus.registrations where id=v_ticket.registration_id and competition_id=v_ticket.competition_id;
 if not found or v_registration.eligibility_status<>'approved' or v_registration.registration_status<>'confirmed' then raise exception 'Participant is no longer eligible for check-in' using errcode='42501'; end if;
 select * into v_group from abacus.age_groups where id=v_registration.age_group_id and competition_id=v_registration.competition_id;
 select * into v_existing from abacus.attendance_records where ticket_id=v_ticket.id;
 if found then return jsonb_build_object('ok',true,'already_checked_in',true,'student_display_name',v_registration.student_display_name,
 'public_registration_id',v_registration.public_registration_id,'age_group_label',v_group.label,'batch_no',v_registration.batch_no,
 'attendance_status',v_existing.attendance_status,'checked_in_at',v_existing.checked_in_at); end if;
 insert into abacus.attendance_records(competition_id,registration_id,ticket_id,attendance_status,checkin_method,checked_in_by,checked_in_at)
 values(v_ticket.competition_id,v_ticket.registration_id,v_ticket.id,'present',p_method,p_actor_user_id,v_now) returning * into v_existing;
 insert into abacus.audit_events(actor_user_id,actor_kind,action,entity_type,entity_id,metadata)
 values(p_actor_user_id,'staff','participant_checked_in','hall_ticket',v_ticket.id::text,jsonb_build_object('registration_id',v_registration.id,'batch_no',v_registration.batch_no,'method',p_method));
 return jsonb_build_object('ok',true,'already_checked_in',false,'student_display_name',v_registration.student_display_name,
 'public_registration_id',v_registration.public_registration_id,'age_group_label',v_group.label,'batch_no',v_registration.batch_no,
 'attendance_status',v_existing.attendance_status,'checked_in_at',v_existing.checked_in_at);
end; $$;

create or replace function abacus.admin_list_attendance(p_actor_user_id uuid,p_competition_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog,abacus as $$
declare v_role text; v_result jsonb;
begin
 if p_actor_user_id is null or p_competition_id is null then raise exception 'Staff and competition are required' using errcode='22023'; end if;
 v_role:=public.abacus_get_active_staff_role(p_actor_user_id);
 if coalesce(v_role,'') not in ('super_admin','competition_admin','support') then raise exception 'Attendance access denied' using errcode='42501'; end if;
 select coalesce(jsonb_agg(jsonb_build_object('student_display_name',r.student_display_name,'public_registration_id',r.public_registration_id,
 'age_group_label',g.label,'batch_no',r.batch_no,'attendance_status',ar.attendance_status,'checkin_method',ar.checkin_method,'checked_in_at',ar.checked_in_at)
 order by r.batch_no,ar.checked_in_at),'[]'::jsonb) into v_result
 from abacus.attendance_records ar join abacus.registrations r on r.id=ar.registration_id and r.competition_id=ar.competition_id
 join abacus.age_groups g on g.id=r.age_group_id and g.competition_id=r.competition_id where ar.competition_id=p_competition_id;
 return v_result;
end; $$;

revoke all on function abacus.admin_list_hall_ticket_candidates(uuid,uuid) from public,anon,authenticated;
revoke all on function abacus.admin_issue_hall_tickets(uuid,uuid) from public,anon,authenticated;
revoke all on function abacus.admin_check_in_hall_ticket(uuid,text,text) from public,anon,authenticated;
revoke all on function abacus.admin_list_attendance(uuid,uuid) from public,anon,authenticated;
grant execute on function abacus.admin_list_hall_ticket_candidates(uuid,uuid) to service_role;
grant execute on function abacus.admin_issue_hall_tickets(uuid,uuid) to service_role;
grant execute on function abacus.admin_check_in_hall_ticket(uuid,text,text) to service_role;
grant execute on function abacus.admin_list_attendance(uuid,uuid) to service_role;
commit;
