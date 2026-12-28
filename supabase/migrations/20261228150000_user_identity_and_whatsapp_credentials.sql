alter table abacus.login_accounts add column if not exists display_name text;
alter table abacus.login_accounts add column if not exists whatsapp_phone text;
update abacus.login_accounts
set display_name = coalesce(nullif(display_name, ''), username)
where display_name is null or display_name = '';
comment on column abacus.login_accounts.display_name is 'User-provided full name used to derive the username and address credential messages.';
comment on column abacus.login_accounts.whatsapp_phone is 'E.164 digits-only WhatsApp destination for credential message preparation.';
