alter table abacus.registration_intents
  add column if not exists guardian_whatsapp_phone text;

alter table abacus.registration_intents
  add constraint registration_intents_guardian_whatsapp_phone_format
  check (
    guardian_whatsapp_phone is null
    or guardian_whatsapp_phone ~ '^[6-9][0-9]{9}$'
  );

comment on column abacus.registration_intents.guardian_whatsapp_phone
  is 'Guardian-provided Indian WhatsApp mobile number for account setup and consent communications.';
