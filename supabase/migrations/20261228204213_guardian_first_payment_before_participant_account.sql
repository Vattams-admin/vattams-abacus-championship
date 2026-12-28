alter table abacus.registration_intents alter column student_user_id drop not null;
alter table abacus.registration_intents alter column preferred_batch_no drop not null;
alter table abacus.registrations alter column student_user_id drop not null;
alter table abacus.registration_intents drop constraint if exists registration_intents_status_check;
alter table abacus.registration_intents add constraint registration_intents_status_check
  check (status = any (array['awaiting_guardian','consent_given','payment_pending','paid','confirmed','expired','cancelled']));
alter table abacus.registration_intents drop constraint if exists registration_intents_check1;
alter table abacus.registration_intents add constraint registration_intents_check1
  check (
    (status in ('confirmed','paid') and guardian_user_id is not null and confirmed_at is not null and registration_id is not null)
    or status not in ('confirmed','paid')
  );
alter table abacus.registration_payments drop constraint if exists registration_payments_amount_inr_check;
alter table abacus.registration_payments add constraint registration_payments_amount_inr_check
  check (amount_inr = any (array[399,799,400,499]));
alter table abacus.registration_payments drop constraint if exists registration_payments_stage_amount_check;
alter table abacus.registration_payments add constraint registration_payments_stage_amount_check
  check (
    (payment_stage='prebooking' and amount_inr in (399,400))
    or (payment_stage='balance' and amount_inr in (799,499))
  );