create table if not exists abacus.login_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null,
  account_type text not null check (account_type in ('super_admin','competition_admin','reviewer','support','staff','student','participant')),
  created_by uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  is_active boolean not null default true,
  constraint login_accounts_username_format check (username = lower(username) and username ~ '^[a-z0-9][a-z0-9._-]{2,31}$')
);
create unique index if not exists login_accounts_username_lower_uq on abacus.login_accounts (lower(username));
alter table abacus.login_accounts enable row level security;
revoke all on table abacus.login_accounts from anon, authenticated;
comment on table abacus.login_accounts is 'Private username-to-Supabase-Auth account mapping. Access only through trusted Edge Functions using service role.';
