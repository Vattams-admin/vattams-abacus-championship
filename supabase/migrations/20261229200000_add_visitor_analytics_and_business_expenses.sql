begin;
create table if not exists abacus.analytics_events (
  id uuid primary key default gen_random_uuid(),
  visitor_key uuid not null,
  session_key uuid not null,
  page_path text not null check (char_length(page_path) between 1 and 500),
  referrer_host text,
  created_at timestamptz not null default now()
);
create index if not exists analytics_events_created_at_idx on abacus.analytics_events(created_at desc);
create index if not exists analytics_events_visitor_created_idx on abacus.analytics_events(visitor_key, created_at desc);
create table if not exists abacus.business_expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null default current_date,
  category text not null check (char_length(category) between 2 and 80),
  description text not null check (char_length(description) between 2 and 500),
  amount_inr numeric(12,2) not null check (amount_inr > 0),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists business_expenses_date_idx on abacus.business_expenses(expense_date desc);
alter table abacus.analytics_events enable row level security;
alter table abacus.business_expenses enable row level security;
revoke all on abacus.analytics_events, abacus.business_expenses from public, anon, authenticated;
grant all on abacus.analytics_events, abacus.business_expenses to service_role;
comment on table abacus.analytics_events is 'Privacy-minimal page visit events; random visitor/session IDs only, no IP addresses or personal details.';
comment on table abacus.business_expenses is 'Admin-entered operating expenses used for competition business profit and loss reporting.';
commit;