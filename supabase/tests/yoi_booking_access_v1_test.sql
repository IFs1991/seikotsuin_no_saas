begin;
set local search_path=extensions,public,pg_catalog;
select no_plan();
select has_table('public','yoi_salon_listings','owner-verified listing');
select has_table('public','yoi_salon_listing_menus','scoped public menus');
select has_table('public','yoi_salon_listing_consents','consent evidence');
select has_table('public','reservation_acquisition_attributions','verified acquisition evidence');
select ok(not has_table_privilege('authenticated','public.yoi_salon_listings','insert'),'no user self-grant');
select is(
  (select count(*) from (values ('yoi_salon_listings'), ('yoi_salon_listing_menus'),
    ('yoi_salon_listing_consents'), ('reservation_acquisition_attributions')) t(table_name)
   join pg_class c on c.oid=format('public.%I',table_name)::regclass
   where c.relrowsecurity and not exists (
     select 1 from unnest(array['anon','authenticated']) client,
       unnest(array['SELECT','INSERT','UPDATE','DELETE']) privilege
     where has_table_privilege(client, c.oid, privilege))),
  4::bigint,'all four listing and attribution tables enforce RLS and deny direct client access');
select is(
  (select count(*) from (values ('yoi_booking_catalog_v1(uuid,uuid)'),
    ('yoi_booking_access_v1(uuid,uuid,jsonb)'), ('get_yoi_booking_replay_v1(uuid,text,text,jsonb,uuid)'),
    ('create_yoi_booking_v1(uuid,text,text,jsonb,jsonb)')) f(signature)
   join pg_proc p on p.oid=('public.'||signature)::regprocedure
   where not p.prosecdef and has_function_privilege('service_role',p.oid,'EXECUTE')
     and not has_function_privilege('anon',p.oid,'EXECUTE')
     and not has_function_privilege('authenticated',p.oid,'EXECUTE')),
  4::bigint,'all four Yoi RPCs are invoker-only and callable by the server role alone among API roles');
select ok(
  (select reloptions @> array['security_invoker=true'] from pg_class
   where oid='app_private.yoi_consented_menus_v1'::regclass)
  and has_table_privilege('service_role','app_private.yoi_consented_menus_v1','SELECT')
  and not has_table_privilege('anon','app_private.yoi_consented_menus_v1','SELECT')
  and not has_table_privilege('authenticated','app_private.yoi_consented_menus_v1','SELECT'),
  'the consent lookup preserves caller permissions and its raw prices are server-only');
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
insert into public.yoi_salon_listings values ('b2000000-0000-4000-8000-000000000001','eeee0000-0000-4000-8000-000000000001','eeee0000-0000-4000-8000-000000000002',now(),true,true,'general_catalog');
insert into public.yoi_salon_listing_consents(id,clinic_id,owner_id,purpose,menu_id,terms_version,evidence_id,granted_at,public_label)
select ('eeee0000-0000-4000-8000-00000000000'||n)::uuid,l.clinic_id,l.verified_owner_id,purpose,
 case when purpose='menu' then 'b2000000-0000-4000-8000-000000000003'::uuid end,'v1',gen_random_uuid(),now(),case when purpose='menu' then 'Approved label' when purpose='listing' then 'Approved clinic' end
from public.yoi_salon_listings l cross join (values(3,'listing'),(4,'menu'),(5,'priority')) p(n,purpose)
where l.clinic_id='b2000000-0000-4000-8000-000000000001';
insert into public.yoi_salon_listing_menus values ('b2000000-0000-4000-8000-000000000001','b2000000-0000-4000-8000-000000000003','eeee0000-0000-4000-8000-000000000004',true);
create function pg_temp.claims(stamp timestamptz) returns jsonb language sql stable as $$
select jsonb_build_object('cid','b2000000-0000-4000-8000-000000000001','mid','b2000000-0000-4000-8000-000000000003',
  'sid','b2000000-0000-4000-8000-000000000004','st',stamp,'qd',30,'dp','general_catalog','qp',5500,'qn',500,
  'source','organic','jti','synthetic-handoff-1234','srf','web','exp',extract(epoch from now())::bigint+900);
$$;
grant execute on function pg_temp.claims(timestamptz) to service_role;
set local role service_role;
select is((select count(*) from public.yoi_booking_catalog_v1('b2000000-0000-4000-8000-000000000001')),1::bigint,'free verified store listed without OS subscription');
select is((select count(*) from public.yoi_booking_catalog_v1('b2000000-0000-4000-8000-000000000002')),0::bigint,'other tenant excluded');
select lives_ok($$select public.create_yoi_booking_v1('b2000000-0000-4000-8000-000000000001',repeat('1',64),repeat('2',64),pg_temp.booking(pg_temp.slot_at()),pg_temp.claims(pg_temp.slot_at()))$$,'free organic booking');
select lives_ok($$select public.create_yoi_booking_v1('b2000000-0000-4000-8000-000000000001',repeat('1',64),repeat('2',64),pg_temp.booking(pg_temp.slot_at()),pg_temp.claims(pg_temp.slot_at()))$$,'same handoff replays');
select is((select count(*) from public.reservation_acquisition_attributions where clinic_id='b2000000-0000-4000-8000-000000000001' and source='organic'),1::bigint,'one verified organic attribution');
select throws_ok($$select public.create_yoi_booking_v1('b2000000-0000-4000-8000-000000000001',repeat('3',64),repeat('4',64),pg_temp.booking(pg_temp.slot_at()+interval '1 hour'),pg_temp.claims(pg_temp.slot_at()+interval '1 hour'))$$,'YS002','HANDOFF_CONFLICT','reuse with a different booking rolls back');
select throws_ok($$select public.create_yoi_booking_v1('b2000000-0000-4000-8000-000000000001',repeat('9',64),repeat('2',64),pg_temp.booking(pg_temp.slot_at()),pg_temp.claims(pg_temp.slot_at()))$$,'YS002','HANDOFF_CONFLICT','same handoff and input on a second browser cannot retrieve the receipt');
select is((select count(*) from public.customers where clinic_id='b2000000-0000-4000-8000-000000000001'),1::bigint,'rolled-back acquisition leaves no patient');
select lives_ok($$select public.create_yoi_booking_v1('b2000000-0000-4000-8000-000000000001',repeat('3',64),repeat('4',64),pg_temp.booking(pg_temp.slot_at()+interval '1 hour'),
 pg_temp.claims(pg_temp.slot_at()+interval '1 hour')||'{"jti":"synthetic-priority-123","source":"priority","agreement_id":"eeee0000-0000-4000-8000-000000000005","proposal_id":"eeee0000-0000-4000-8000-000000000006","proposal_version":"3"}')$$,'priority requires signed proposal and owner agreement');
select is(public.get_yoi_booking_replay_v1('b2000000-0000-4000-8000-000000000001',repeat('1',64),repeat('2',64),pg_temp.claims(pg_temp.slot_at()))->>'menu_name','Approved label','committed receipt uses approved public label');
select throws_ok($$select public.create_yoi_booking_v1('b2000000-0000-4000-8000-000000000001',repeat('5',64),repeat('6',64),pg_temp.booking(pg_temp.slot_at()+interval '2 hours'),pg_temp.claims(pg_temp.slot_at()+interval '2 hours')||'{"jti":"synthetic-new-fee-quote","qn":0}')$$,'YS008','PRICE_CHANGED','nominating fee rechecked on a new handoff even if total is unchanged');
reset role;
update public.menus set price='NaN'::numeric where id='b2000000-0000-4000-8000-000000000003';
set local role service_role;
select is((select count(*) from public.yoi_booking_catalog_v1('b2000000-0000-4000-8000-000000000001')),0::bigint,
  'a menu without a valid monetary amount is not offered in the general catalog');
select is(
  public.get_yoi_booking_replay_v1('b2000000-0000-4000-8000-000000000001',repeat('1',64),repeat('2',64),
    pg_temp.claims(pg_temp.slot_at()))->>'menu_name',
  'Approved label','an invalid subsequent price does not revoke an authorized receipt');
reset role;
update public.yoi_salon_listings set display_policy='restricted_catalog' where clinic_id='b2000000-0000-4000-8000-000000000001';
select is((select count(*) from public.yoi_booking_catalog_v1('b2000000-0000-4000-8000-000000000001')),0::bigint,
  'restricted publication also requires a bookable menu price');
update public.menus set price=5000 where id='b2000000-0000-4000-8000-000000000003';
update public.yoi_salon_listings set display_policy='general_catalog' where clinic_id='b2000000-0000-4000-8000-000000000001';
update public.resources set nomination_fee=600 where id='b2000000-0000-4000-8000-000000000004';
set local role service_role;
select is(
  public.create_yoi_booking_v1('b2000000-0000-4000-8000-000000000001',repeat('1',64),repeat('2',64),
    pg_temp.booking(pg_temp.slot_at()),pg_temp.claims(pg_temp.slot_at()))->>'reservation_id',
  (select reservation_id::text from public.reservation_acquisition_attributions where jti='synthetic-handoff-1234'),
  'the create RPC returns the committed receipt after a nomination fee change');
reset role;
update public.yoi_salon_listing_consents set revoked_at=now() where purpose='priority' and clinic_id='b2000000-0000-4000-8000-000000000001';
select is(public.yoi_booking_access_v1('b2000000-0000-4000-8000-000000000001','b2000000-0000-4000-8000-000000000003',pg_temp.claims(pg_temp.slot_at())||'{"source":"priority","agreement_id":"eeee0000-0000-4000-8000-000000000005"}'),false,'revoked priority agreement denied');
update public.yoi_salon_listings set display_policy='restricted_catalog' where clinic_id='b2000000-0000-4000-8000-000000000001';
select is((select clinic_name from public.yoi_booking_catalog_v1('b2000000-0000-4000-8000-000000000001')),'Approved clinic','clinic label bound to signed-off copy');
select is((select price from public.yoi_booking_catalog_v1('b2000000-0000-4000-8000-000000000001')),null::numeric,'restricted DTO hides price');
update public.yoi_salon_listing_menus set published=false where clinic_id='b2000000-0000-4000-8000-000000000001';
select is((select count(*) from public.yoi_booking_catalog_v1('b2000000-0000-4000-8000-000000000001')),0::bigint,'withdrawn menu excluded');
select ok(not has_function_privilege('anon','public.create_yoi_booking_v1(uuid,text,text,jsonb,jsonb)','execute') and not has_function_privilege('authenticated','public.create_yoi_booking_v1(uuid,text,text,jsonb,jsonb)','execute'),'direct acquisition writes denied');
select throws_ok($$update public.yoi_salon_listing_consents set terms_version='changed' where id='eeee0000-0000-4000-8000-000000000004'$$,'P0001','Insert a new consent; evidence is immutable','historical terms retained');
select throws_ok($$insert into public.yoi_salon_listing_consents(id,clinic_id,owner_id,purpose,terms_version,evidence_id,granted_at,public_label) select gen_random_uuid(),clinic_id,owner_id,purpose,'new',gen_random_uuid(),now(),public_label from public.yoi_salon_listing_consents where id='eeee0000-0000-4000-8000-000000000003'$$,'23505',null,'two active listing agreements rejected');
update public.yoi_salon_listing_consents set revoked_at=now() where id='eeee0000-0000-4000-8000-000000000003';
insert into public.yoi_salon_listing_consents(id,clinic_id,owner_id,purpose,terms_version,evidence_id,granted_at,public_label)
select gen_random_uuid(),clinic_id,owner_id,'listing','2',gen_random_uuid(),now(),'Republished clinic' from public.yoi_salon_listing_consents where id='eeee0000-0000-4000-8000-000000000003';
update public.yoi_salon_listing_menus set published=true where clinic_id='b2000000-0000-4000-8000-000000000001';
update public.yoi_salon_listings set display_policy='general_catalog' where clinic_id='b2000000-0000-4000-8000-000000000001';
select throws_ok($$select public.get_yoi_booking_replay_v1('b2000000-0000-4000-8000-000000000001',repeat('1',64),repeat('2',64),pg_temp.claims(pg_temp.slot_at()))$$,'YS002','HANDOFF_CONFLICT','republishing cannot expose the former consent label');
update public.yoi_salon_listing_consents set revoked_at=now() where id='eeee0000-0000-4000-8000-000000000004';
set local role service_role;
select is((select count(*) from public.yoi_booking_catalog_v1('b2000000-0000-4000-8000-000000000001')),0::bigint,
  'revoking menu consent immediately removes a still-published menu from the catalog');
select throws_ok($$select public.get_yoi_booking_replay_v1('b2000000-0000-4000-8000-000000000001',repeat('1',64),
  repeat('2',64),pg_temp.claims(pg_temp.slot_at()))$$,'YS010','HANDOFF_UNAVAILABLE',
  'menu consent is rechecked before replaying a receipt');
select * from finish();
rollback;
