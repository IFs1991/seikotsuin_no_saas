begin;
set local search_path = extensions, public, pg_catalog;
select plan(41);

insert into public.clinics(id,name,is_active) values
 ('b2000000-0000-4000-8000-000000000001','A',true),('b2000000-0000-4000-8000-000000000002','B',true);
insert into public.clinic_settings(clinic_id,category,settings) values
 ('b2000000-0000-4000-8000-000000000001','booking_calendar','{"allowOnlineBooking":true,"autoConfirm":true}'),
 ('b2000000-0000-4000-8000-000000000001','clinic_hours','{"hoursByDay":{"monday":{"isOpen":true,"timeSlots":[{"start":"09:00","end":"17:00"}]}}}');
insert into public.menus(id,clinic_id,name,duration_minutes,price,is_public,is_active,is_deleted) values
 ('b2000000-0000-4000-8000-000000000003','b2000000-0000-4000-8000-000000000001','Menu',30,5000,true,true,false);
insert into public.resources(id,clinic_id,name,type,nomination_fee,supported_menus,is_active,is_bookable,is_deleted)
 values ('b2000000-0000-4000-8000-000000000004','b2000000-0000-4000-8000-000000000001','Staff','staff',500,
 array['b2000000-0000-4000-8000-000000000003']::uuid[],true,true,false);
create function pg_temp.slot_at() returns timestamptz stable language sql as $$
 select (date_trunc('week',now() at time zone 'Asia/Tokyo') + interval '7 days 10 hours') at time zone 'Asia/Tokyo';
$$;
insert into public.staff_shifts(clinic_id,staff_id,start_time,end_time,status) values
 ('b2000000-0000-4000-8000-000000000001','b2000000-0000-4000-8000-000000000004',
 pg_temp.slot_at()-interval '1 hour',pg_temp.slot_at()+interval '5 hours','confirmed');
create function pg_temp.booking(at_slot timestamptz) returns jsonb stable language sql as $$
 select jsonb_build_object('menu_id','b2000000-0000-4000-8000-000000000003','staff_id','b2000000-0000-4000-8000-000000000004',
   'name','Synthetic','email','booking@example.invalid','phone','000000','start_time',at_slot,'end_time',at_slot+interval '30 min',
   'expected_price',5500,'hours',(select settings from public.clinic_settings where clinic_id='b2000000-0000-4000-8000-000000000001' and category='clinic_hours'),
   'calendar',(select settings from public.clinic_settings where clinic_id='b2000000-0000-4000-8000-000000000001' and category='booking_calendar'),
   'form',null,'intake','[]'::jsonb);
$$;
grant execute on function pg_temp.booking(timestamptz),pg_temp.slot_at() to service_role;
set local role service_role;
select lives_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('a',64),repeat('b',64),pg_temp.booking(pg_temp.slot_at()))$$,'create booking with the server role');
select is((select count(*) from public.public_booking_requests where clinic_id='b2000000-0000-4000-8000-000000000001'),1::bigint,'one receipt');
select is((select price from public.reservations where clinic_id='b2000000-0000-4000-8000-000000000001'),5500::numeric,'persist menu plus nomination');
select is((select status::text from public.reservations where clinic_id='b2000000-0000-4000-8000-000000000001'),'confirmed','persisted auto-confirm');
select is((select count(*) from public.email_outbox where clinic_id='b2000000-0000-4000-8000-000000000001'),1::bigint,'one durable message');
select is(public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('a',64),repeat('b',64),pg_temp.booking(pg_temp.slot_at())),
  public.get_public_booking_replay_v1('b2000000-0000-4000-8000-000000000001',repeat('a',64),repeat('b',64)), 'identical replay result');
select throws_ok($$select public.get_public_booking_replay_v1('b2000000-0000-4000-8000-000000000001',repeat('a',64),repeat('c',64))$$,'YS002','IDEMPOTENCY_CONFLICT','changed payload rejected');
select is(public.get_public_booking_replay_v1('b2000000-0000-4000-8000-000000000002',repeat('a',64),repeat('b',64)),null::jsonb,'tenant B has no receipt');
select throws_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('c',64),repeat('b',64),pg_temp.booking(pg_temp.slot_at()))$$,'YS001','SLOT_UNAVAILABLE','second request cannot consume occupied slot');
select is((select count(*) from public.customers where clinic_id='b2000000-0000-4000-8000-000000000001'),1::bigint,'no orphan customer');
select is((select count(*) from public.reservations where clinic_id='b2000000-0000-4000-8000-000000000001'),1::bigint,'one reservation after retries');
select is((select count(*) from public.reservation_notifications where clinic_id='b2000000-0000-4000-8000-000000000001' and status='enqueued'),1::bigint,'one completed claim');
select throws_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('d',64),repeat('b',64),pg_temp.booking(pg_temp.slot_at()+interval '1 hour')||'{"expected_price":1}')$$,'YS008','PRICE_CHANGED','obsolete price requires reconfirmation');
select throws_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('e',64),repeat('b',64),pg_temp.booking(pg_temp.slot_at()+interval '1 hour')||'{"calendar":{}}')$$,'YS008','SETTINGS_CHANGED','stale reception settings rejected');
reset role;
update public.clinic_settings set settings=settings-'autoConfirm' where clinic_id='b2000000-0000-4000-8000-000000000001' and category='booking_calendar';
set local role service_role;
select lives_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('e',64),repeat('b',64),pg_temp.booking(pg_temp.slot_at()+interval '1 hour')||'{"staff_id":null,"expected_price":5000}')$$,'auto assignment succeeds');
select is((select price from public.reservations where clinic_id='b2000000-0000-4000-8000-000000000001' and not is_staff_requested),5000::numeric,'no nomination charge for auto assignment');
select is((select status::text from public.reservations where clinic_id='b2000000-0000-4000-8000-000000000001' and not is_staff_requested),'unconfirmed','missing autoConfirm stays pending');
select is((select count(*) from public.customers where clinic_id='b2000000-0000-4000-8000-000000000001'),2::bigint,'anonymous matching contacts create separate patients');
select throws_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000002',repeat('c',64),repeat('b',64),pg_temp.booking(pg_temp.slot_at()))$$,'YS008','SETTINGS_CHANGED','other clinic cannot consume booking scope');
reset role;
update public.menus set options='[{"id":"extra","name":"Synthetic option","isActive":true,"priceDelta":300,"durationDeltaMinutes":10}]'
 where id='b2000000-0000-4000-8000-000000000003';
set local role service_role;
select lives_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('f',64),repeat('b',64),
 pg_temp.booking(pg_temp.slot_at()+interval '2 hours')||jsonb_build_object('option_ids',array['extra'],'expected_price',5800,'end_time',pg_temp.slot_at()+interval '160 minutes'))$$,'server resolves option price and duration');
select is((select price from public.reservations where clinic_id='b2000000-0000-4000-8000-000000000001' and start_time=pg_temp.slot_at()+interval '2 hours'),5800::numeric,'menu + option + nomination snapshot');
select throws_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('9',64),repeat('b',64),
 pg_temp.booking(pg_temp.slot_at()+interval '3 hours')||'{"option_ids":["extra","extra"]}')$$,'YS008','OPTION_CHANGED','duplicate option denied');
select throws_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('8',64),repeat('b',64),
 pg_temp.booking(pg_temp.slot_at()+interval '3 hours')||'{"option_ids":["other-clinic-option"]}')$$,'YS008','OPTION_CHANGED','option outside catalog denied');
reset role;

-- The blocks UI stores one row for an entire weekly series.
create function pg_temp.candidates(at_slot timestamptz) returns bigint stable language sql as $$
 select count(*) from public.public_booking_candidates_v1(
   'b2000000-0000-4000-8000-000000000001','b2000000-0000-4000-8000-000000000003',array[at_slot]);
$$;
grant execute on function pg_temp.candidates(timestamptz) to service_role;
insert into public.blocks(id,clinic_id,resource_id,start_time,end_time,recurrence_rule)
 values ('b2000000-0000-4000-8000-000000000009','b2000000-0000-4000-8000-000000000001',
   'b2000000-0000-4000-8000-000000000004',pg_temp.slot_at()-interval '7 days'+interval '4 hours',
   pg_temp.slot_at()-interval '7 days'+interval '270 minutes','FREQ=WEEKLY;COUNT=2');
set local role service_role;
select is(pg_temp.candidates(pg_temp.slot_at()+interval '4 hours'),0::bigint,'the second weekly block removes the slot from search');
select throws_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('6',64),repeat('b',64),
 pg_temp.booking(pg_temp.slot_at()+interval '4 hours'))$$,'YS001','SLOT_UNAVAILABLE','the same weekly occurrence is rejected on write');
select is(pg_temp.candidates(pg_temp.slot_at()+interval '270 minutes'),1::bigint,'a slot starting at the recurring block end remains eligible');
reset role;
update public.blocks set recurrence_rule='FREQ=WEEKLY;COUNT=1' where id='b2000000-0000-4000-8000-000000000009';
select is(pg_temp.candidates(pg_temp.slot_at()+interval '4 hours'),1::bigint,'a finished counted series no longer blocks');
update public.blocks set recurrence_rule='FREQ=MONTHLY;BYDAY=MO' where id='b2000000-0000-4000-8000-000000000009';
select is(pg_temp.candidates(pg_temp.slot_at()+interval '4 hours'),0::bigint,'an active unsupported recurrence closes this resource to public booking');
update public.blocks set is_active=false where id='b2000000-0000-4000-8000-000000000009';
select is(pg_temp.candidates(pg_temp.slot_at()+interval '4 hours'),1::bigint,'deactivating an unsupported series restores availability');

-- Exercise the same master-price contract as the public legacy path (#188).
update public.menus set price=-100 where id='b2000000-0000-4000-8000-000000000003';
set local role service_role;
select throws_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('1',64),repeat('b',64),
 pg_temp.booking(pg_temp.slot_at()+interval '3 hours')||'{"expected_price":400}')$$,'YS008','PRICE_CHANGED','a positive total cannot mask a negative menu price');
reset role;
update public.menus set price=0, options='[{"id":"discount","name":"Discount","priceDelta":-1}]'
 where id='b2000000-0000-4000-8000-000000000003';
set local role service_role;
select throws_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('2',64),repeat('b',64),
 pg_temp.booking(pg_temp.slot_at()+interval '4 hours')||'{"staff_id":null,"option_ids":["discount"],"expected_price":-1}')$$,'YS008','PRICE_CHANGED','option discounts cannot produce a negative snapshot');
select lives_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('3',64),repeat('b',64),
 pg_temp.booking(pg_temp.slot_at()+interval '3 hours')||'{"staff_id":null,"expected_price":0}')$$,'zero-price menus accept a quote of zero');
select is((select price from public.reservations where clinic_id='b2000000-0000-4000-8000-000000000001' and start_time=pg_temp.slot_at()+interval '3 hours'),0::numeric,'zero remains the stored snapshot');
reset role;
update public.menus set price='NaN' where id='b2000000-0000-4000-8000-000000000003';
set local role service_role;
select throws_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('4',64),repeat('b',64),
 pg_temp.booking(pg_temp.slot_at()+interval '4 hours')||'{"expected_price":"NaN"}')$$,'YS008','PRICE_CHANGED','non-finite menu price cannot produce a snapshot');
reset role;
update public.menus set price=5000 where id='b2000000-0000-4000-8000-000000000003';
update public.resources set nomination_fee='NaN' where id='b2000000-0000-4000-8000-000000000004';
set local role service_role;
select throws_ok($$select public.create_public_reservation_v1('b2000000-0000-4000-8000-000000000001',repeat('5',64),repeat('b',64),
 pg_temp.booking(pg_temp.slot_at()+interval '4 hours')||'{"expected_price":"NaN"}')$$,'YS008','PRICE_CHANGED','non-finite nomination fee cannot produce a snapshot');
reset role;
-- Both reservations were accepted before an operator increased the menu buffer.
update public.menus set buffer_before_minutes=0, buffer_after_minutes=0
 where id='b2000000-0000-4000-8000-000000000003';
insert into public.reservations(id,clinic_id,menu_id,staff_id,customer_id,start_time,end_time,status)
 values ('b2000000-0000-4000-8000-00000000000a','b2000000-0000-4000-8000-000000000001',
   'b2000000-0000-4000-8000-000000000003','b2000000-0000-4000-8000-000000000004',
   (select customer_id from public.reservations where clinic_id='b2000000-0000-4000-8000-000000000001' and start_time=pg_temp.slot_at()),
   pg_temp.slot_at()+interval '30 min',pg_temp.slot_at()+interval '60 min','confirmed');
update public.menus set buffer_after_minutes=10 where id='b2000000-0000-4000-8000-000000000003';
select lives_ok($$update public.reservations set status='arrived' where id='b2000000-0000-4000-8000-00000000000a'$$,
 'a new menu buffer does not prevent checking in an existing adjacent reservation');
select lives_ok($$update public.reservations set status='completed' where id='b2000000-0000-4000-8000-00000000000a'$$,
 'a new menu buffer does not prevent completing that reservation');
select throws_ok($$update public.reservations set start_time=pg_temp.slot_at()+interval '35 min', end_time=pg_temp.slot_at()+interval '55 min'
 where id='b2000000-0000-4000-8000-00000000000a'$$,'23P01','SLOT_UNAVAILABLE','moving an existing reservation checks current buffers');
update public.reservations set status='cancelled' where id='b2000000-0000-4000-8000-00000000000a';
select throws_ok($$update public.reservations set status='confirmed' where id='b2000000-0000-4000-8000-00000000000a'$$,
 '23P01','SLOT_UNAVAILABLE','restoring a cancelled reservation checks current buffers');
update public.reservations set status='confirmed', is_deleted=true where id='b2000000-0000-4000-8000-00000000000a';
select throws_ok($$update public.reservations set is_deleted=false where id='b2000000-0000-4000-8000-00000000000a'$$,
 '23P01','SLOT_UNAVAILABLE','restoring a deleted reservation checks current buffers');

set local role authenticated;
select throws_ok($$insert into public.reservations(clinic_id,menu_id,staff_id,customer_id,start_time,end_time,status)
 values ('b2000000-0000-4000-8000-000000000001','b2000000-0000-4000-8000-000000000003','b2000000-0000-4000-8000-000000000004',
 'b2000000-0000-4000-8000-000000000005',pg_temp.slot_at(),pg_temp.slot_at()+interval '30 minutes','confirmed')$$,
 '42501',null,'out-of-scope DML denied before private interval lookup');
reset role;
select * from finish();
rollback;
