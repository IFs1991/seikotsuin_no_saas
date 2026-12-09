begin;

set local search_path = pg_catalog, extensions, public, auth;

select plan(32);

-- T01: RPC security attributes and fixed search_path are preserved
select ok(
  exists (
    select 1
    from pg_proc routine
    where routine.oid = 'public.create_staff_availability_reservation(uuid,uuid,uuid,text,uuid,uuid,timestamptz,timestamptz,text,text,boolean,jsonb,uuid)'::regprocedure
      and not routine.prosecdef
      and coalesce(routine.proconfig, array[]::text[]) = array['search_path=pg_catalog, public']
  ),
  'T01: create_staff_availability_reservation remains SECURITY INVOKER with fixed search_path'
);

-- T02: Function ACL remains service_role only (no PUBLIC / anon / authenticated EXECUTE)
select ok(
  not has_function_privilege(
    'anon',
    'public.create_staff_availability_reservation(uuid,uuid,uuid,text,uuid,uuid,timestamptz,timestamptz,text,text,boolean,jsonb,uuid)'::regprocedure,
    'EXECUTE'
  )
  and not has_function_privilege(
    'authenticated',
    'public.create_staff_availability_reservation(uuid,uuid,uuid,text,uuid,uuid,timestamptz,timestamptz,text,text,boolean,jsonb,uuid)'::regprocedure,
    'EXECUTE'
  )
  and not exists (
    select 1
    from pg_proc routine
    cross join lateral aclexplode(coalesce(routine.proacl, acldefault('f', routine.proowner))) acl
    where routine.oid = 'public.create_staff_availability_reservation(uuid,uuid,uuid,text,uuid,uuid,timestamptz,timestamptz,text,text,boolean,jsonb,uuid)'::regprocedure
      and acl.grantee = 0
      and acl.privilege_type = 'EXECUTE'
  )
  and has_function_privilege(
    'service_role',
    'public.create_staff_availability_reservation(uuid,uuid,uuid,text,uuid,uuid,timestamptz,timestamptz,text,text,boolean,jsonb,uuid)'::regprocedure,
    'EXECUTE'
  ),
  'T02: EXECUTE on create_staff_availability_reservation is granted only to service_role (and owner)'
);

-- Setup synthetic Tenant A and Tenant B fixtures
insert into public.clinics (id, name)
values
  ('f1880000-0000-4000-8000-000000000001', '__os188_clinic_a__'),
  ('f1880000-0000-4000-8000-000000000002', '__os188_clinic_b__');

insert into public.clinic_line_credentials (
  clinic_id, messaging_channel_id, login_channel_id,
  channel_secret_encrypted, assertion_private_key_encrypted, assertion_kid,
  is_active, credentials_verified_at, setup_completed_at
)
values
  (
    'f1880000-0000-4000-8000-000000000001',
    'os188-msg-a',
    'os188-login-a',
    'enc-secret-a',
    'enc-key-a',
    'os188-kid-a',
    true,
    now(),
    now()
  ),
  (
    'f1880000-0000-4000-8000-000000000002',
    'os188-msg-b',
    'os188-login-b',
    'enc-secret-b',
    'enc-key-b',
    'os188-kid-b',
    true,
    now(),
    now()
  );

insert into public.clinic_feature_flags (
  clinic_id, line_booking_enabled, line_notification_enabled, line_chat_enabled
)
values
  ('f1880000-0000-4000-8000-000000000001', false, true, false),
  ('f1880000-0000-4000-8000-000000000002', false, true, false);

insert into public.resources (
  id, clinic_id, name, type, nomination_fee, is_active, is_bookable, is_deleted
)
values
  ('f1880000-0000-4000-8000-000000000011', 'f1880000-0000-4000-8000-000000000001', '__os188_staff_a_nom__', 'staff', 1500.00, true, true, false),
  ('f1880000-0000-4000-8000-000000000012', 'f1880000-0000-4000-8000-000000000001', '__os188_staff_a_zero__', 'staff', 0.00, true, true, false),
  ('f1880000-0000-4000-8000-000000000013', 'f1880000-0000-4000-8000-000000000002', '__os188_staff_b__', 'staff', 2000.00, true, true, false);

insert into public.customers (
  id, clinic_id, name, phone, line_user_id, is_deleted
)
values
  ('f1880000-0000-4000-8000-000000000021', 'f1880000-0000-4000-8000-000000000001', '__os188_cust_a1__', '09018800001', 'U-os188-a1', false),
  ('f1880000-0000-4000-8000-000000000022', 'f1880000-0000-4000-8000-000000000001', '__os188_cust_a2__', '09018800002', 'U-os188-a2', false),
  ('f1880000-0000-4000-8000-000000000023', 'f1880000-0000-4000-8000-000000000001', '__os188_cust_a3__', '09018800003', 'U-os188-a3', false),
  ('f1880000-0000-4000-8000-000000000024', 'f1880000-0000-4000-8000-000000000002', '__os188_cust_b1__', '09018800004', 'U-os188-b1', false);

insert into public.menus (
  id, clinic_id, name, price, duration_minutes, is_insurance_applicable, is_active, is_public, is_deleted
)
values
  ('f1880000-0000-4000-8000-000000000031', 'f1880000-0000-4000-8000-000000000001', '__os188_menu_5000__', 5000.00, 30, false, true, true, false),
  ('f1880000-0000-4000-8000-000000000032', 'f1880000-0000-4000-8000-000000000001', '__os188_menu_zero__', 0.00, 30, false, true, true, false),
  ('f1880000-0000-4000-8000-000000000033', 'f1880000-0000-4000-8000-000000000001', '__os188_menu_private_only__', 4500.00, 30, false, true, false, false),
  ('f1880000-0000-4000-8000-000000000034', 'f1880000-0000-4000-8000-000000000002', '__os188_menu_b_9000__', 9000.00, 30, false, true, true, false);

-- Prior visited history required by create_staff_availability_event
insert into public.reservations (
  id, clinic_id, customer_id, menu_id, staff_id, start_time, end_time,
  status, channel, price, staff_nomination_fee, is_staff_requested, is_deleted
)
values
  (
    'f1880000-0000-4000-8000-000000000041',
    'f1880000-0000-4000-8000-000000000001',
    'f1880000-0000-4000-8000-000000000021',
    'f1880000-0000-4000-8000-000000000031',
    'f1880000-0000-4000-8000-000000000011',
    now() - interval '20 days',
    now() - interval '20 days' + interval '30 minutes',
    'arrived',
    'phone',
    0.00,
    0.00,
    false,
    false
  ),
  (
    'f1880000-0000-4000-8000-000000000042',
    'f1880000-0000-4000-8000-000000000001',
    'f1880000-0000-4000-8000-000000000022',
    'f1880000-0000-4000-8000-000000000031',
    'f1880000-0000-4000-8000-000000000011',
    now() - interval '19 days',
    now() - interval '19 days' + interval '30 minutes',
    'arrived',
    'phone',
    0.00,
    0.00,
    false,
    false
  ),
  (
    'f1880000-0000-4000-8000-000000000043',
    'f1880000-0000-4000-8000-000000000001',
    'f1880000-0000-4000-8000-000000000023',
    'f1880000-0000-4000-8000-000000000032',
    'f1880000-0000-4000-8000-000000000012',
    now() - interval '18 days',
    now() - interval '18 days' + interval '30 minutes',
    'arrived',
    'phone',
    0.00,
    0.00,
    false,
    false
  );

-- Historical unconfirmed reservation with NULL price (must never be bulk-rewritten)
insert into public.reservations (
  id, clinic_id, customer_id, menu_id, staff_id, start_time, end_time,
  status, channel, price, actual_price, staff_nomination_fee, is_staff_requested, is_deleted
)
values (
  'f1880000-0000-4000-8000-000000000049',
  'f1880000-0000-4000-8000-000000000001',
  'f1880000-0000-4000-8000-000000000023',
  'f1880000-0000-4000-8000-000000000031',
  'f1880000-0000-4000-8000-000000000011',
  now() + interval '5 days',
  now() + interval '5 days' + interval '30 minutes',
  'unconfirmed',
  'web',
  null,
  null,
  0.00,
  true,
  false
);

insert into public.patient_staff_preferences (
  clinic_id, customer_id, staff_id, notification_enabled
)
values
  ('f1880000-0000-4000-8000-000000000001', 'f1880000-0000-4000-8000-000000000021', 'f1880000-0000-4000-8000-000000000011', true),
  ('f1880000-0000-4000-8000-000000000001', 'f1880000-0000-4000-8000-000000000022', 'f1880000-0000-4000-8000-000000000011', true),
  ('f1880000-0000-4000-8000-000000000001', 'f1880000-0000-4000-8000-000000000023', 'f1880000-0000-4000-8000-000000000012', true);

-- Create availability events under service_role
set local role service_role;

select * from public.create_staff_availability_event(
  'f1880000-0000-4000-8000-000000000101',
  'f1880000-0000-4000-8000-000000000001',
  'f1880000-0000-4000-8000-000000000011',
  date_trunc('minute', now() + interval '1 day'),
  'priority_booking',
  null,
  jsonb_build_array(jsonb_build_object(
    'customerId', 'f1880000-0000-4000-8000-000000000021',
    'lineUserId', 'U-os188-a1',
    'text', 'slot 1',
    'bookingUrl', 'https://example.invalid/slot1'
  ))
);

select * from public.create_staff_availability_event(
  'f1880000-0000-4000-8000-000000000102',
  'f1880000-0000-4000-8000-000000000001',
  'f1880000-0000-4000-8000-000000000011',
  date_trunc('minute', now() + interval '2 days'),
  'priority_booking',
  null,
  jsonb_build_array(jsonb_build_object(
    'customerId', 'f1880000-0000-4000-8000-000000000022',
    'lineUserId', 'U-os188-a2',
    'text', 'slot 2',
    'bookingUrl', 'https://example.invalid/slot2'
  ))
);

select * from public.create_staff_availability_event(
  'f1880000-0000-4000-8000-000000000103',
  'f1880000-0000-4000-8000-000000000001',
  'f1880000-0000-4000-8000-000000000012',
  date_trunc('minute', now() + interval '3 days'),
  'priority_booking',
  null,
  jsonb_build_array(jsonb_build_object(
    'customerId', 'f1880000-0000-4000-8000-000000000023',
    'lineUserId', 'U-os188-a3',
    'text', 'slot 3',
    'bookingUrl', 'https://example.invalid/slot3'
  ))
);

select * from public.create_staff_availability_event(
  'f1880000-0000-4000-8000-000000000104',
  'f1880000-0000-4000-8000-000000000001',
  'f1880000-0000-4000-8000-000000000011',
  date_trunc('minute', now() + interval '4 days'),
  'priority_booking',
  null,
  jsonb_build_array(jsonb_build_object(
    'customerId', 'f1880000-0000-4000-8000-000000000021',
    'lineUserId', 'U-os188-a1',
    'text', 'slot 4',
    'bookingUrl', 'https://example.invalid/slot4'
  ))
);

-- T03: Direct execution by authenticated role is denied (42501)
set local role authenticated;
select throws_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000101',
      'f1880000-0000-4000-8000-000000000021',
      'U-os188-a1',
      'f1880000-0000-4000-8000-000000000031',
      'f1880000-0000-4000-8000-000000000011',
      date_trunc('minute', now() + interval '1 day'),
      date_trunc('minute', now() + interval '1 day') + interval '30 minutes',
      null,
      'line',
      true,
      '[]'::jsonb,
      null
    )
  $$,
  '42501',
  null,
  'T03: authenticated role cannot execute create_staff_availability_reservation directly'
);

set local role service_role;

-- T04: Nominated claim (menu=5000, staff nomination_fee=1500, p_is_staff_requested=true) succeeds
select lives_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000101',
      'f1880000-0000-4000-8000-000000000021',
      'U-os188-a1',
      'f1880000-0000-4000-8000-000000000031',
      'f1880000-0000-4000-8000-000000000011',
      date_trunc('minute', now() + interval '1 day'),
      date_trunc('minute', now() + interval '1 day') + interval '30 minutes',
      '初回LINE空き枠予約',
      'line',
      true,
      '[]'::jsonb,
      null
    )
  $$,
  'T04: nominated availability claim creates reservation under service_role'
);

-- T05 [RED on main]: Nominated claim persists price=6500.00, staff_nomination_fee=1500.00, actual_price IS NULL
select is(
  (
    select row(r.price, r.staff_nomination_fee, r.is_staff_requested, r.actual_price)::text
    from public.staff_availability_notifications n
    join public.reservations r on r.id = n.booked_reservation_id
    where n.availability_event_id = 'f1880000-0000-4000-8000-000000000101'
  ),
  row(6500.00::numeric(10,2), 1500.00::numeric(10,2), true, null::numeric(10,2))::text,
  'T05: nominated claim persists price=6500.00, staff_nomination_fee=1500.00, and actual_price=NULL'
);

-- T06: Second claim of same event is rejected atomically
select throws_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000101',
      'f1880000-0000-4000-8000-000000000021',
      'U-os188-a1',
      'f1880000-0000-4000-8000-000000000031',
      'f1880000-0000-4000-8000-000000000011',
      date_trunc('minute', now() + interval '1 day'),
      date_trunc('minute', now() + interval '1 day') + interval '30 minutes',
      null,
      'line',
      true,
      '[]'::jsonb,
      null
    )
  $$,
  'P0001',
  'STAFF_AVAILABILITY_CLAIM_CONFLICT',
  'T06: duplicate claim of already-booked availability event is rejected'
);

-- Master price change AFTER booking (menu 5000->8000, staff nomination 1500->3000), then arrived transition
update public.menus
set price = 8000.00
where id = 'f1880000-0000-4000-8000-000000000031';

update public.resources
set nomination_fee = 3000.00
where id = 'f1880000-0000-4000-8000-000000000011';

update public.reservations
set status = 'arrived'
where id = (
  select booked_reservation_id
  from public.staff_availability_notifications
  where availability_event_id = 'f1880000-0000-4000-8000-000000000101'
);

-- T07 [RED on main]: After master price change and arrived transition, snapshot, patient_visit_summary, and daily_report_items all match 6500.00
select is(
  (
    select row(
      r.price,
      r.staff_nomination_fee,
      r.actual_price,
      pvs.total_revenue,
      dri.fee,
      dr.total_revenue
    )::text
    from public.staff_availability_notifications n
    join public.reservations r on r.id = n.booked_reservation_id
    join public.patient_visit_summary pvs on pvs.patient_id = r.customer_id and pvs.clinic_id = r.clinic_id
    join public.daily_report_items dri on dri.reservation_id = r.id and dri.clinic_id = r.clinic_id
    join public.daily_reports dr on dr.id = dri.daily_report_id
    where n.availability_event_id = 'f1880000-0000-4000-8000-000000000101'
  ),
  row(
    6500.00::numeric(10,2),
    1500.00::numeric(10,2),
    null::numeric(10,2),
    6500.00::numeric,
    6500.00::numeric(10,2),
    6500.00::numeric(10,2)
  )::text,
  'T07: master price edits do not mutate snapshot and arrived visit matches 6500.00 across patient_visit_summary and daily_report_items'
);

-- Restore menu=5000.00 and staff nomination=1500.00 for non-nominated test
update public.menus
set price = 5000.00
where id = 'f1880000-0000-4000-8000-000000000031';

update public.resources
set nomination_fee = 1500.00
where id = 'f1880000-0000-4000-8000-000000000011';

-- Claim with p_is_staff_requested = false (non-nominated contract: 5000 + 0 = 5000 even when staff has nomination_fee=1500)
select * from public.create_staff_availability_reservation(
  'f1880000-0000-4000-8000-000000000001',
  'f1880000-0000-4000-8000-000000000102',
  'f1880000-0000-4000-8000-000000000022',
  'U-os188-a2',
  'f1880000-0000-4000-8000-000000000031',
  'f1880000-0000-4000-8000-000000000011',
  date_trunc('minute', now() + interval '2 days'),
  date_trunc('minute', now() + interval '2 days') + interval '30 minutes',
  null,
  'line',
  false,
  '[]'::jsonb,
  null
);

-- T08 [RED on main]: Non-nominated reservation saves price=5000.00, staff_nomination_fee=0.00, actual_price=NULL
select is(
  (
    select row(r.price, r.staff_nomination_fee, r.is_staff_requested, r.actual_price)::text
    from public.staff_availability_notifications n
    join public.reservations r on r.id = n.booked_reservation_id
    where n.availability_event_id = 'f1880000-0000-4000-8000-000000000102'
  ),
  row(5000.00::numeric(10,2), 0.00::numeric(10,2), false, null::numeric(10,2))::text,
  'T08: non-nominated reservation persists price=5000.00 and staff_nomination_fee=0.00'
);

-- Transition Customer A2 reservation to arrived (without actual_price override)
update public.reservations
set status = 'arrived'
where id = (
  select booked_reservation_id
  from public.staff_availability_notifications
  where availability_event_id = 'f1880000-0000-4000-8000-000000000102'
);

-- T09 [RED on main]: 5,000-yen non-nominated arrived reservation yields 5000.00 in both patient_visit_summary and daily_report_items
select is(
  (
    select row(pvs.total_revenue, dri.fee)::text
    from public.staff_availability_notifications n
    join public.reservations r on r.id = n.booked_reservation_id
    join public.patient_visit_summary pvs on pvs.patient_id = r.customer_id and pvs.clinic_id = r.clinic_id
    join public.daily_report_items dri on dri.reservation_id = r.id and dri.clinic_id = r.clinic_id
    where n.availability_event_id = 'f1880000-0000-4000-8000-000000000102'
  ),
  row(5000.00::numeric, 5000.00::numeric(10,2))::text,
  'T09: 5,000-yen non-nominated arrived visit equals 5000.00 in both patient_visit_summary and daily_report_items'
);

-- T10: Notes-only update after master menu price change does not recalculate price or set actual_price
update public.menus
set price = 7700.00
where id = 'f1880000-0000-4000-8000-000000000031';

update public.reservations
set notes = '受付メモのみ更新'
where id = (
  select booked_reservation_id
  from public.staff_availability_notifications
  where availability_event_id = 'f1880000-0000-4000-8000-000000000102'
);

select is(
  (
    select row(r.price, r.staff_nomination_fee, r.actual_price, dri.fee)::text
    from public.staff_availability_notifications n
    join public.reservations r on r.id = n.booked_reservation_id
    join public.daily_report_items dri on dri.reservation_id = r.id and dri.clinic_id = r.clinic_id
    where n.availability_event_id = 'f1880000-0000-4000-8000-000000000102'
  ),
  row(5000.00::numeric(10,2), 0.00::numeric(10,2), null::numeric(10,2), 5000.00::numeric(10,2))::text,
  'T10: notes-only update preserves saved price=5000.00 and leaves actual_price=NULL'
);

update public.menus
set price = 5000.00
where id = 'f1880000-0000-4000-8000-000000000031';

-- T11 [RED on main]: Explicit 0-yen menu persists price=0.00 (not NULL)
select * from public.create_staff_availability_reservation(
  'f1880000-0000-4000-8000-000000000001',
  'f1880000-0000-4000-8000-000000000103',
  'f1880000-0000-4000-8000-000000000023',
  'U-os188-a3',
  'f1880000-0000-4000-8000-000000000032',
  'f1880000-0000-4000-8000-000000000012',
  date_trunc('minute', now() + interval '3 days'),
  date_trunc('minute', now() + interval '3 days') + interval '30 minutes',
  null,
  'line',
  true,
  '[]'::jsonb,
  null
);

select is(
  (
    select row(r.price, r.staff_nomination_fee, r.actual_price)::text
    from public.staff_availability_notifications n
    join public.reservations r on r.id = n.booked_reservation_id
    where n.availability_event_id = 'f1880000-0000-4000-8000-000000000103'
  ),
  row(0.00::numeric(10,2), 0.00::numeric(10,2), null::numeric(10,2))::text,
  'T11: explicit 0-yen menu persists price=0.00 (non-NULL) and staff_nomination_fee=0.00'
);

-- T12: Explicit actual_price override is preserved across notes updates and used by both arrived views
update public.reservations
set actual_price = 4200.00
where id = (
  select booked_reservation_id
  from public.staff_availability_notifications
  where availability_event_id = 'f1880000-0000-4000-8000-000000000102'
);

update public.reservations
set notes = '実績確定後のメモ更新'
where id = (
  select booked_reservation_id
  from public.staff_availability_notifications
  where availability_event_id = 'f1880000-0000-4000-8000-000000000102'
);

select is(
  (
    select row(r.price, r.actual_price, pvs.total_revenue, dri.fee)::text
    from public.staff_availability_notifications n
    join public.reservations r on r.id = n.booked_reservation_id
    join public.patient_visit_summary pvs on pvs.patient_id = r.customer_id and pvs.clinic_id = r.clinic_id
    join public.daily_report_items dri on dri.reservation_id = r.id and dri.clinic_id = r.clinic_id
    where n.availability_event_id = 'f1880000-0000-4000-8000-000000000102'
  ),
  row(5000.00::numeric(10,2), 4200.00::numeric(10,2), 4200.00::numeric, 4200.00::numeric(10,2))::text,
  'T12: explicit actual_price=4200.00 is preserved on notes update while original price=5000.00 snapshot remains intact'
);

-- T13: Same-amount confirmation contract (confirm_daily_report_item_pricing) & metric boundary (arrived vs completed)
select is(
  (
    select row(c.estimated_total, c.pricing_snapshot_status, cust.total_revenue)::text
    from public.staff_availability_notifications n
    join public.daily_report_items dri on dri.reservation_id = n.booked_reservation_id
    cross join lateral public.confirm_daily_report_item_pricing(
      'f1880000-0000-4000-8000-000000000001',
      dri.id,
      null,
      null,
      false,
      '同額確定テスト',
      null
    ) c
    join public.customers cust on cust.id = 'f1880000-0000-4000-8000-000000000021'
    where n.availability_event_id = 'f1880000-0000-4000-8000-000000000101'
  ),
  row(6500.00::numeric, 'confirmed'::text, 0.00::numeric(10,2))::text,
  'T13: confirm_daily_report_item_pricing confirms 6500.00 while customers.total_revenue stays 0.00 until status=completed'
);

-- T14: Transitioning to status=completed updates customers.total_revenue with saved snapshot 6500.00
update public.reservations
set status = 'completed'
where id = (
  select booked_reservation_id
  from public.staff_availability_notifications
  where availability_event_id = 'f1880000-0000-4000-8000-000000000101'
);

select is(
  (
    select c.total_revenue
    from public.customers c
    where c.id = 'f1880000-0000-4000-8000-000000000021'
  ),
  6500.00::numeric(10,2),
  'T14: completed transition syncs customers.total_revenue to saved snapshot 6500.00'
);

-- T15: Cross-clinic menu_id (Clinic B menu on Clinic A claim) is rejected
select throws_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000104',
      'f1880000-0000-4000-8000-000000000021',
      'U-os188-a1',
      'f1880000-0000-4000-8000-000000000034',
      'f1880000-0000-4000-8000-000000000011',
      date_trunc('minute', now() + interval '4 days'),
      date_trunc('minute', now() + interval '4 days') + interval '30 minutes',
      null,
      'line',
      true,
      '[]'::jsonb,
      null
    )
  $$,
  'P0001',
  'STAFF_AVAILABILITY_CLAIM_CONFLICT',
  'T15: cross-clinic menu_id is rejected'
);

-- T16: Cross-clinic staff_id (Clinic B staff on Clinic A claim) is rejected
select throws_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000104',
      'f1880000-0000-4000-8000-000000000021',
      'U-os188-a1',
      'f1880000-0000-4000-8000-000000000031',
      'f1880000-0000-4000-8000-000000000013',
      date_trunc('minute', now() + interval '4 days'),
      date_trunc('minute', now() + interval '4 days') + interval '30 minutes',
      null,
      'line',
      true,
      '[]'::jsonb,
      null
    )
  $$,
  'P0001',
  'STAFF_AVAILABILITY_CLAIM_CONFLICT',
  'T16: cross-clinic staff_id is rejected'
);

-- T17: Cross-clinic customer_id is rejected
select throws_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000104',
      'f1880000-0000-4000-8000-000000000024',
      'U-os188-b1',
      'f1880000-0000-4000-8000-000000000031',
      'f1880000-0000-4000-8000-000000000011',
      date_trunc('minute', now() + interval '4 days'),
      date_trunc('minute', now() + interval '4 days') + interval '30 minutes',
      null,
      'line',
      true,
      '[]'::jsonb,
      null
    )
  $$,
  'P0001',
  'STAFF_AVAILABILITY_NOTIFICATION_NOT_FOUND',
  'T17: cross-clinic customer_id is rejected'
);

-- T18: Non-public menu (is_public=false) is rejected
select throws_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000104',
      'f1880000-0000-4000-8000-000000000021',
      'U-os188-a1',
      'f1880000-0000-4000-8000-000000000033',
      'f1880000-0000-4000-8000-000000000011',
      date_trunc('minute', now() + interval '4 days'),
      date_trunc('minute', now() + interval '4 days') + interval '30 minutes',
      null,
      'line',
      true,
      '[]'::jsonb,
      null
    )
  $$,
  'P0001',
  'STAFF_AVAILABILITY_CLAIM_CONFLICT',
  'T18: non-public menu (is_public=false) is rejected'
);

-- T19: Mismatched LINE identity is rejected
select throws_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000104',
      'f1880000-0000-4000-8000-000000000021',
      'U-wrong-user',
      'f1880000-0000-4000-8000-000000000031',
      'f1880000-0000-4000-8000-000000000011',
      date_trunc('minute', now() + interval '4 days'),
      date_trunc('minute', now() + interval '4 days') + interval '30 minutes',
      null,
      'line',
      true,
      '[]'::jsonb,
      null
    )
  $$,
  'P0001',
  'STAFF_AVAILABILITY_NOTIFICATION_NOT_FOUND',
  'T19: mismatched LINE user identity is rejected'
);

-- T20: Historical NULL-price reservation remains untouched (no bulk backfill)
select ok(
  exists (
    select 1
    from public.reservations r
    where r.id = 'f1880000-0000-4000-8000-000000000049'
      and r.price is null
      and r.actual_price is null
      and r.staff_nomination_fee = 0.00
  ),
  'T20: pre-existing NULL-price reservation is not automatically overwritten'
);

-- T21: Direct execution by anon role is denied at runtime (42501)
set local role anon;
select throws_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000104',
      'f1880000-0000-4000-8000-000000000021',
      'U-os188-a1',
      'f1880000-0000-4000-8000-000000000031',
      'f1880000-0000-4000-8000-000000000011',
      date_trunc('minute', now() + interval '4 days'),
      date_trunc('minute', now() + interval '4 days') + interval '30 minutes',
      null,
      'line',
      true,
      '[]'::jsonb,
      null
    )
  $$,
  '42501',
  null,
  'T21: anon role cannot execute create_staff_availability_reservation directly'
);
set local role service_role;

-- T22: NULL p_is_staff_requested fails closed
select throws_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000104',
      'f1880000-0000-4000-8000-000000000021',
      'U-os188-a1',
      'f1880000-0000-4000-8000-000000000031',
      'f1880000-0000-4000-8000-000000000011',
      date_trunc('minute', now() + interval '4 days'),
      date_trunc('minute', now() + interval '4 days') + interval '30 minutes',
      null,
      'line',
      null,
      '[]'::jsonb,
      null
    )
  $$,
  'P0001',
  'STAFF_AVAILABILITY_CLAIM_CONFLICT',
  'T22: NULL p_is_staff_requested is rejected fail-closed'
);

insert into public.menus (
  id, clinic_id, name, price, duration_minutes, is_insurance_applicable, is_active, is_public, is_deleted
)
values
  ('f1880000-0000-4000-8000-000000000035', 'f1880000-0000-4000-8000-000000000001', '__os188_menu_negative__', -100.00, 30, false, true, true, false),
  ('f1880000-0000-4000-8000-000000000036', 'f1880000-0000-4000-8000-000000000001', '__os188_menu_deleted__', 5000.00, 30, false, true, true, true),
  ('f1880000-0000-4000-8000-000000000037', 'f1880000-0000-4000-8000-000000000001', '__os188_menu_inactive__', 5000.00, 30, false, false, true, false);

-- T23: Negative menu price fails closed
select throws_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000104',
      'f1880000-0000-4000-8000-000000000021',
      'U-os188-a1',
      'f1880000-0000-4000-8000-000000000035',
      'f1880000-0000-4000-8000-000000000011',
      date_trunc('minute', now() + interval '4 days'),
      date_trunc('minute', now() + interval '4 days') + interval '30 minutes',
      null,
      'line',
      true,
      '[]'::jsonb,
      null
    )
  $$,
  'P0001',
  'STAFF_AVAILABILITY_CLAIM_CONFLICT',
  'T23: negative menu price is rejected fail-closed'
);

-- T24: Deleted menu is rejected
select throws_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000104',
      'f1880000-0000-4000-8000-000000000021',
      'U-os188-a1',
      'f1880000-0000-4000-8000-000000000036',
      'f1880000-0000-4000-8000-000000000011',
      date_trunc('minute', now() + interval '4 days'),
      date_trunc('minute', now() + interval '4 days') + interval '30 minutes',
      null,
      'line',
      true,
      '[]'::jsonb,
      null
    )
  $$,
  'P0001',
  'STAFF_AVAILABILITY_CLAIM_CONFLICT',
  'T24: deleted menu (is_deleted=true) is rejected'
);

-- T25: Inactive menu is rejected
select throws_ok(
  $$
    select * from public.create_staff_availability_reservation(
      'f1880000-0000-4000-8000-000000000001',
      'f1880000-0000-4000-8000-000000000104',
      'f1880000-0000-4000-8000-000000000021',
      'U-os188-a1',
      'f1880000-0000-4000-8000-000000000037',
      'f1880000-0000-4000-8000-000000000011',
      date_trunc('minute', now() + interval '4 days'),
      date_trunc('minute', now() + interval '4 days') + interval '30 minutes',
      null,
      'line',
      true,
      '[]'::jsonb,
      null
    )
  $$,
  'P0001',
  'STAFF_AVAILABILITY_CLAIM_CONFLICT',
  'T25: inactive menu (is_active=false) is rejected'
);

-- T26: Explicit 0.00 snapshot remains 0.00 upon arrival even after menu master price increases
update public.menus
set price = 3000.00
where id = 'f1880000-0000-4000-8000-000000000032';

update public.reservations
set status = 'arrived'
where id = (
  select booked_reservation_id
  from public.staff_availability_notifications
  where availability_event_id = 'f1880000-0000-4000-8000-000000000103'
);

select is(
  (
    select row(dri.fee, pvs.total_revenue)::text
    from public.staff_availability_notifications n
    join public.reservations r on r.id = n.booked_reservation_id
    join public.daily_report_items dri on dri.reservation_id = r.id and dri.clinic_id = r.clinic_id
    join public.patient_visit_summary pvs on pvs.patient_id = r.customer_id and pvs.clinic_id = r.clinic_id
    where n.availability_event_id = 'f1880000-0000-4000-8000-000000000103'
  ),
  row(0.00::numeric(10,2), 0.00::numeric(10,2))::text,
  'T26: explicit 0-yen snapshot stays 0.00 across daily_report_items and patient_visit_summary after master price edit'
);

-- T27: Explicit 0.00 menu + positive nomination fee (1500.00) persists price=1500.00, unconfirmed status, and reward
update public.menus
set price = 0.00
where id = 'f1880000-0000-4000-8000-000000000032';

update public.resources
set nomination_fee = 1500.00
where id = 'f1880000-0000-4000-8000-000000000011';

select * from public.create_staff_availability_reservation(
  'f1880000-0000-4000-8000-000000000001',
  'f1880000-0000-4000-8000-000000000104',
  'f1880000-0000-4000-8000-000000000021',
  'U-os188-a1',
  'f1880000-0000-4000-8000-000000000032',
  'f1880000-0000-4000-8000-000000000011',
  date_trunc('minute', now() + interval '4 days'),
  date_trunc('minute', now() + interval '4 days') + interval '30 minutes',
  null,
  'line',
  true,
  '[]'::jsonb,
  null
);

select is(
  (
    select row(
      r.price,
      r.staff_nomination_fee,
      r.actual_price,
      r.status,
      exists (
        select 1
        from public.reservation_rewards rw
        where rw.reservation_id = r.id
          and rw.clinic_id = r.clinic_id
          and rw.status = 'issued'
      )
    )::text
    from public.staff_availability_notifications n
    join public.reservations r on r.id = n.booked_reservation_id
    where n.availability_event_id = 'f1880000-0000-4000-8000-000000000104'
  ),
  row(1500.00::numeric(10,2), 1500.00::numeric(10,2), null::numeric(10,2), 'unconfirmed'::text, true)::text,
  'T27: 0-yen menu with 1500 nomination fee persists price=1500.00, status=unconfirmed, and issued reward'
);

-- Isolate each amount case in its own event and time slot.
create function pg_temp.claim_price(
  menu_price numeric, nomination_fee numeric, requested boolean, slot_offset interval
) returns numeric
language plpgsql as $test$
declare
  clinic constant uuid := 'f1880000-0000-4000-8000-000000000001';
  staff constant uuid := 'f1880000-0000-4000-8000-000000000011';
  customer constant uuid := 'f1880000-0000-4000-8000-000000000021';
  menu constant uuid := 'f1880000-0000-4000-8000-000000000031';
  event_id uuid := gen_random_uuid();
  starts_at timestamptz := date_trunc('minute', now() + interval '2 days') + slot_offset;
  reservation_id uuid;
begin
  update public.menus set price = menu_price where id = menu;
  update public.resources set nomination_fee = claim_price.nomination_fee where id = staff;
  perform public.create_staff_availability_event(
    event_id, clinic, staff, starts_at, 'priority_booking', null,
    jsonb_build_array(jsonb_build_object('customerId', customer, 'lineUserId', 'U-os188-a1',
      'text', 'price boundary', 'bookingUrl', 'https://example.invalid/price'))
  );
  select booked.id into strict reservation_id
  from public.create_staff_availability_reservation(
    clinic, event_id, customer, 'U-os188-a1', menu, staff,
    starts_at, starts_at + interval '30 minutes', null, 'line', requested, '[]'::jsonb, null
  ) booked;
  return (select price from public.reservations where id = reservation_id);
end
$test$;

select throws_ok(
  $$select pg_temp.claim_price('NaN', 0, true, interval '1 hour')$$,
  'P0001', 'STAFF_AVAILABILITY_CLAIM_CONFLICT', 'T28: reject NaN menu price'
);
select throws_ok(
  $$select pg_temp.claim_price(100, 'NaN', true, interval '2 hours')$$,
  'P0001', 'STAFF_AVAILABILITY_CLAIM_CONFLICT', 'T29: reject NaN nomination fee'
);
select throws_ok(
  $$select pg_temp.claim_price(99999999.99, 0.01, true, interval '3 hours')$$,
  'P0001', 'STAFF_AVAILABILITY_CLAIM_CONFLICT', 'T30: reject total above numeric(10,2) range'
);
select is(pg_temp.claim_price(99999999.98, 0.01, true, interval '4 hours'),
  99999999.99, 'T31: accept the largest representable snapshot');
select is(pg_temp.claim_price(99999999.99, 0.01, false, interval '5 hours'),
  99999999.99, 'T32: exclude an unrequested nomination fee from the total');

select * from finish();

rollback;
