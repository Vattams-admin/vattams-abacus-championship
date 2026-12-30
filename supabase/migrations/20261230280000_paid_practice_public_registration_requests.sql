-- Paid Practice public registration requests. Account creation remains admin-controlled.
create table if not exists abacus.practice_only_registration_requests (
  id uuid primary key default gen_random_uuid(),
  student_name text not null check (length(trim(student_name)) between 2 and 120),
  guardian_name text not null check (length(trim(guardian_name)) between 2 and 120),
  email text not null,
  phone text not null check (length(regexp_replace(phone, '[^0-9]', '', 'g')) between 10 and 15),
  age_group_id uuid not null references abacus.age_groups(id) on delete restrict,
  amount_inr integer not null default 299 check (amount_inr = 299),
  upi_id text not null default 'venkatesan04051985-5@oksbi',
  utr_reference text not null check (length(trim(utr_reference)) between 6 and 80),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text,
  created_user_id uuid references auth.users(id) on delete set null,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  submitted_at timestamptz not null default now()
);
create unique index if not exists practice_only_registration_pending_email_idx
  on abacus.practice_only_registration_requests (lower(email)) where status='pending';
create unique index if not exists practice_only_registration_utr_idx
  on abacus.practice_only_registration_requests (utr_reference);
alter table abacus.practice_only_registration_requests enable row level security;
revoke all on abacus.practice_only_registration_requests from anon, authenticated, public;
grant all on abacus.practice_only_registration_requests to service_role;