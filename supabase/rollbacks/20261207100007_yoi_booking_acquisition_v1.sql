-- Drain the Yoi admission endpoint and disable YOI_BOOKING_ENABLED first.
begin;
revoke execute on function public.create_yoi_booking_v1(uuid,text,text,jsonb,jsonb),
public.get_yoi_booking_replay_v1(uuid,text,text,jsonb,uuid),public.yoi_booking_catalog_v1(uuid,uuid),public.yoi_booking_access_v1(uuid,uuid,jsonb) from service_role;
commit;
-- Restore these exact grants after a forward fix and negative authorization tests.
-- Preserve all listings, consent evidence, confirmed appointments, and attributions.
