-- Stop evaluation workers first. Keep recording confirmations during recovery.
begin;
revoke execute on function public.evaluate_booking_fee_v1(uuid,uuid,uuid,text,uuid,uuid,uuid,text) from service_role;
commit;
-- Retain cohort, first confirmations, policy versions, evidence and all decisions.
-- Forward-fix in a new migration; after reconciliation restore only this grant.
