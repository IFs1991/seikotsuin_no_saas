-- Spec: docs/stabilization/spec-public-reservation-price-snapshot-v0.1.md (Issue #188)
-- Rollback: supabase/rollbacks/20261202071815_public_reservation_price_snapshot_rollback.sql
--   (blocked by design; use online booking disablement or a reviewed forward-fix migration, see spec §7)
-- No historical rows in public.reservations are rewritten here.
begin;

set local lock_timeout = '5s';
set local statement_timeout = '60s';

do $preflight$
begin
  if to_regprocedure(
    'public.create_staff_availability_reservation(uuid,uuid,uuid,text,uuid,uuid,timestamptz,timestamptz,text,text,boolean,jsonb,uuid)'
  ) is null then
    raise exception 'OS-188 preflight failed: public.create_staff_availability_reservation is missing';
  end if;

  if (
    select pg_catalog.string_agg(
      column_row.attname || ':' || pg_catalog.format_type(column_row.atttypid, column_row.atttypmod),
      ',' order by column_row.attname
    )
    from pg_catalog.pg_attribute column_row
    where column_row.attrelid = 'public.reservations'::regclass
      and column_row.attname in ('actual_price', 'is_staff_requested', 'price', 'staff_nomination_fee')
      and not column_row.attisdropped
  ) is distinct from
    'actual_price:numeric(10,2),is_staff_requested:boolean,price:numeric(10,2),staff_nomination_fee:numeric(10,2)'
  then
    raise exception 'OS-188 preflight failed: public.reservations pricing columns drifted';
  end if;

  if (
    select pg_catalog.format_type(column_row.atttypid, column_row.atttypmod)
    from pg_catalog.pg_attribute column_row
    where column_row.attrelid = 'public.menus'::regclass
      and column_row.attname = 'price'
      and not column_row.attisdropped
  ) is distinct from 'numeric(10,2)'
  or (
    select pg_catalog.format_type(column_row.atttypid, column_row.atttypmod)
    from pg_catalog.pg_attribute column_row
    where column_row.attrelid = 'public.resources'::regclass
      and column_row.attname = 'nomination_fee'
      and not column_row.attisdropped
  ) is distinct from 'numeric(10,2)'
  then
    raise exception 'OS-188 preflight failed: menus.price or resources.nomination_fee drifted';
  end if;
end
$preflight$;

create or replace function public.create_staff_availability_reservation(
  p_clinic_id uuid,
  p_event_id uuid,
  p_customer_id uuid,
  p_line_user_id text,
  p_menu_id uuid,
  p_staff_id uuid,
  p_start_time timestamptz,
  p_end_time timestamptz,
  p_notes text,
  p_channel text,
  p_is_staff_requested boolean,
  p_intake_responses jsonb,
  p_campaign_id uuid
)
returns table (
  id uuid,
  start_time timestamptz,
  end_time timestamptz,
  status text,
  updated_at timestamptz
)
language plpgsql
security invoker
set search_path = pg_catalog, public
as $function$
declare
  locked_event public.staff_availability_events%rowtype;
  locked_notification public.staff_availability_notifications%rowtype;
  inserted_reservation public.reservations%rowtype;
  v_resource_nomination_fee numeric(10,2);
  v_resource_found boolean := false;
  v_menu_price numeric(10,2);
  v_menu_found boolean := false;
  v_staff_nomination_fee numeric(10,2);
  v_price numeric;
  v_max_price constant numeric := 99999999.99;
begin
  select event.*
  into locked_event
  from public.staff_availability_events event
  where event.id = p_event_id
    and event.clinic_id = p_clinic_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'STAFF_AVAILABILITY_NOT_FOUND';
  end if;

  if locked_event.status not in ('open', 'notified')
     or locked_event.staff_id <> p_staff_id
     or locked_event.available_datetime <> p_start_time then
    raise exception using errcode = 'P0001', message = 'STAFF_AVAILABILITY_CLAIM_CONFLICT';
  end if;

  select notification.*
  into locked_notification
  from public.staff_availability_notifications notification
  where notification.availability_event_id = p_event_id
    and notification.clinic_id = p_clinic_id
    and notification.customer_id = p_customer_id
    and notification.line_user_id = p_line_user_id
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'STAFF_AVAILABILITY_NOTIFICATION_NOT_FOUND';
  end if;

  if locked_notification.status not in ('pending', 'sent') then
    raise exception using errcode = 'P0001', message = 'STAFF_AVAILABILITY_CLAIM_CONFLICT';
  end if;

  select resource.nomination_fee
  into v_resource_nomination_fee
  from public.resources resource
  where resource.id = p_staff_id
    and resource.clinic_id = p_clinic_id
    and resource.type = 'staff'
    and resource.is_active = true
    and resource.is_bookable = true
    and resource.is_deleted = false;
  v_resource_found := found;

  select menu.price
  into v_menu_price
  from public.menus menu
  where menu.id = p_menu_id
    and menu.clinic_id = p_clinic_id
    and menu.is_active = true
    and menu.is_public = true
    and menu.is_deleted = false;
  v_menu_found := found;

  if not exists (
    select 1
    from public.customers customer
    where customer.id = p_customer_id
      and customer.clinic_id = p_clinic_id
      and customer.line_user_id = p_line_user_id
      and customer.is_deleted = false
  ) or not v_resource_found
     or not v_menu_found
     or v_menu_price is null
     or v_menu_price not between 0 and v_max_price
     or coalesce(v_resource_nomination_fee, 0) not between 0 and v_max_price
     or p_is_staff_requested is null
     or p_end_time <= p_start_time
     or p_start_time <= now()
     or p_channel <> 'line' then
    raise exception using errcode = 'P0001', message = 'STAFF_AVAILABILITY_CLAIM_CONFLICT';
  end if;

  v_staff_nomination_fee := case
    when p_is_staff_requested then coalesce(v_resource_nomination_fee, 0)::numeric(10,2)
    else 0::numeric(10,2)
  end;
  v_price := v_menu_price + v_staff_nomination_fee;
  if v_price > v_max_price then
    raise exception using errcode = 'P0001', message = 'STAFF_AVAILABILITY_CLAIM_CONFLICT';
  end if;

  insert into public.reservations (
    clinic_id,
    customer_id,
    menu_id,
    staff_id,
    start_time,
    end_time,
    status,
    notes,
    channel,
    is_staff_requested,
    staff_nomination_fee,
    price,
    intake_responses,
    campaign_id
  ) values (
    p_clinic_id,
    p_customer_id,
    p_menu_id,
    p_staff_id,
    p_start_time,
    p_end_time,
    'unconfirmed',
    p_notes,
    'line',
    p_is_staff_requested,
    v_staff_nomination_fee,
    v_price,
    coalesce(p_intake_responses, '[]'::jsonb),
    p_campaign_id
  )
  returning * into inserted_reservation;

  update public.staff_availability_notifications notification
  set
    status = 'booked',
    booked_reservation_id = inserted_reservation.id,
    booked_at = now()
  where notification.id = locked_notification.id
    and notification.clinic_id = p_clinic_id;

  update public.staff_availability_events event
  set status = 'booked'
  where event.id = p_event_id
    and event.clinic_id = p_clinic_id;

  insert into public.reservation_rewards (
    clinic_id,
    reservation_id,
    reward_type,
    status,
    metadata
  ) values (
    p_clinic_id,
    inserted_reservation.id,
    locked_event.reward_type,
    'issued',
    jsonb_build_object(
      'source', 'staff_availability_event',
      'availability_event_id', p_event_id,
      'notification_id', locked_notification.id
    )
  );

  return query
  select
    inserted_reservation.id,
    inserted_reservation.start_time,
    inserted_reservation.end_time,
    inserted_reservation.status::text,
    inserted_reservation.updated_at;
end
$function$;

revoke all on function public.create_staff_availability_reservation(
  uuid, uuid, uuid, text, uuid, uuid, timestamptz, timestamptz,
  text, text, boolean, jsonb, uuid
) from public, anon, authenticated;

grant execute on function public.create_staff_availability_reservation(
  uuid, uuid, uuid, text, uuid, uuid, timestamptz, timestamptz,
  text, text, boolean, jsonb, uuid
) to service_role;

do $postflight$
declare
  v_oid oid := 'public.create_staff_availability_reservation(uuid,uuid,uuid,text,uuid,uuid,timestamptz,timestamptz,text,text,boolean,jsonb,uuid)'::regprocedure;
begin
  if exists (
    select 1
    from pg_catalog.pg_proc proc
    where proc.oid = v_oid
      and (
        proc.prosecdef
        or coalesce(proc.proconfig, array[]::text[]) <> array['search_path=pg_catalog, public']
      )
  ) then
    raise exception 'OS-188 postflight failed: security invoker or search_path drifted';
  end if;

  if exists (
    select 1
    from pg_catalog.pg_proc proc
    cross join lateral pg_catalog.aclexplode(
      coalesce(proc.proacl, pg_catalog.acldefault('f', proc.proowner))
    ) acl
    where proc.oid = v_oid
      and acl.privilege_type = 'EXECUTE'
      and (
        acl.grantee = 0
        or pg_catalog.pg_get_userbyid(acl.grantee) not in ('postgres', 'service_role')
      )
  ) or not pg_catalog.has_function_privilege('service_role', v_oid, 'EXECUTE') then
    raise exception 'OS-188 postflight failed: unexpected EXECUTE privileges on create_staff_availability_reservation';
  end if;
end
$postflight$;

commit;
