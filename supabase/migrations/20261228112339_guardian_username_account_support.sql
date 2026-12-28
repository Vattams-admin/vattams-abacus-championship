alter table abacus.login_accounts add column if not exists contact_email text;
alter table abacus.login_accounts drop constraint if exists login_accounts_account_type_check;
alter table abacus.login_accounts add constraint login_accounts_account_type_check
  check (account_type in ('super_admin','competition_admin','reviewer','support','staff','student','participant','guardian'));
comment on column abacus.login_accounts.contact_email is 'Optional guardian contact address used only for consent matching; never used as a login identifier.';
