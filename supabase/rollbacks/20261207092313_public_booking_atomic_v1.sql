-- Operator action after putting the application in suspended mode and draining writers.
-- Keep confirmed bookings, receipts, the replay RPC, and protection for existing intervals.
begin;
revoke execute on function public.create_public_reservation_v1(uuid,text,text,jsonb) from service_role;
revoke execute on function public.claim_priced_staff_availability_v1(uuid,uuid,uuid,text,uuid,uuid,timestamptz,timestamptz,text,text,boolean,jsonb,uuid,numeric) from service_role;
commit;
-- Forward fix: apply corrected functions in a new migration. Regrant only these
-- signatures to service_role and verify synthetic replay before resuming.
