revoke all on function abacus.abacus_create_registration_intent(text,uuid,text,integer) from public,anon,authenticated;
grant execute on function abacus.abacus_create_registration_intent(text,uuid,text,integer) to service_role;
revoke all on function abacus.confirm_guardian_registration(uuid,uuid,text,text,date) from public,anon,authenticated;
grant execute on function abacus.confirm_guardian_registration(uuid,uuid,text,text,date) to service_role;
revoke all on function abacus.confirm_guardian_registration_by_token(text,text,date) from public,anon,authenticated;
grant execute on function abacus.confirm_guardian_registration_by_token(text,text,date) to service_role;