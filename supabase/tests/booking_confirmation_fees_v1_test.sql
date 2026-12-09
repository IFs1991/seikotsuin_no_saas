begin;
set local search_path=extensions,public,pg_catalog;
select no_plan();
select has_table('public','booking_confirmation_events','durable first confirmation');
select has_table('public','booking_fee_evaluations','append-only dry-run evaluations');
select ok(not has_table_privilege('authenticated','public.booking_fee_evaluations','insert'),'client cannot evaluate or grant itself an exemption');
create function pg_temp.f(n integer) returns uuid language sql immutable as $$
 select ('b2020000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid;
$$;
grant execute on function pg_temp.f(integer) to service_role;
create function pg_temp.event(n integer) returns uuid language sql stable as $$
 select event_id from public.booking_confirmation_events where reservation_id=pg_temp.f(n) and clinic_id=pg_temp.f(1);
$$;
grant execute on function pg_temp.event(integer) to service_role;
insert into public.clinics(id,name) values(pg_temp.f(1),'Clinic A'),(pg_temp.f(2),'Clinic B');
insert into public.menus(id,clinic_id,name,price,duration_minutes) values(pg_temp.f(3),pg_temp.f(1),'Menu',5000,30);
insert into public.resources(id,clinic_id,type,name) values(pg_temp.f(4),pg_temp.f(1),'staff','Resource');
insert into public.customers(id,clinic_id,name,phone) values(pg_temp.f(5),pg_temp.f(1),'Synthetic','000');
insert into public.reservations(id,clinic_id,menu_id,staff_id,customer_id,start_time,end_time,status,channel)
select pg_temp.f(n),pg_temp.f(1),pg_temp.f(3),pg_temp.f(4),pg_temp.f(5),now()+n*interval '1 day',now()+n*interval '1 day'+interval '30 minutes',
 (case when n=10 then 'unconfirmed' else 'confirmed' end),
 (case when n=12 then 'line' else 'web' end)
from generate_series(10,12) n;
select is((select count(*) from public.booking_confirmation_events where clinic_id=pg_temp.f(1)),2::bigint,'confirmed inserts captured across web and LINE, pending excluded');
update public.reservations set status='confirmed' where id=pg_temp.f(10);
update public.reservations set status='cancelled' where id=pg_temp.f(10);
update public.reservations set status='confirmed' where id=pg_temp.f(10);
select is((select count(*) from public.booking_confirmation_events where reservation_id=pg_temp.f(10)),1::bigint,'manual confirmation and reconfirmation emit one event');
insert into public.yoi_salon_listings values(pg_temp.f(1),pg_temp.f(71),pg_temp.f(72),now(),true,true,'general_catalog');
insert into public.yoi_salon_listing_consents(id,clinic_id,owner_id,purpose,menu_id,terms_version,evidence_id,granted_at,public_label)
 select pg_temp.f(n),pg_temp.f(1),pg_temp.f(71),purpose,case when n=74 then pg_temp.f(3) end,'v1',gen_random_uuid(),now(),'Synthetic'
 from (values(73,'listing'),(74,'menu'),(75,'priority')) d(n,purpose);
-- Stand-in for #201's independently tested service-only acquisition transaction.
insert into public.reservation_acquisition_attributions(reservation_id,clinic_id,menu_id,jti,source,surface,listing_consent_id,menu_consent_id,priority_consent_id,proposal_id,proposal_version)
values(pg_temp.f(10),pg_temp.f(1),pg_temp.f(3),'b202-priority-example','priority','web',pg_temp.f(73),pg_temp.f(74),pg_temp.f(75),pg_temp.f(76),'2'),
(pg_temp.f(11),pg_temp.f(1),pg_temp.f(3),'b202-organic-example','organic','web',pg_temp.f(73),pg_temp.f(74),null,null,null);
insert into public.booking_fee_policies values('fixture',500,'first_confirmed','fixture-v1','fixture-v1','fixture-v1','fixture-v1','fixture-v1',true);
insert into public.booking_contract_evidence(id,clinic_id,authority,authority_location,revision,decision,rule_version,valid_from,valid_until,observed_at,contract_status)
select pg_temp.f(n),case when n=86 then pg_temp.f(2) else pg_temp.f(1) end,authority,'synthetic-location',n,decision,'fixture-v1',
 now()-interval '10 days',now()+interval '10 days',now(),case when decision='eligible' then 'active' else 'none' end
from (values(81,'os','ineligible'),(82,'works','ineligible'),(86,'works','eligible')) d(n,authority,decision);
set local role service_role;
select lives_ok($$select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(11),pg_temp.event(11),'pilot-undecided-v1')$$,'organic evaluation');
select is((select outcome from public.booking_fee_evaluations where request_id=pg_temp.event(11)),'excluded','organic is outside fee basis');
select lives_ok($$select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(10),pg_temp.event(10),'pilot-undecided-v1')$$,'pending policy');
select is((select reason from public.booking_fee_evaluations where request_id=pg_temp.event(10)),'policy_undecided','undecided active policy holds');
create function pg_temp.correct(req integer,previous integer,os integer,works integer) returns uuid language sql as $$
 select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(10),pg_temp.f(req),'fixture',pg_temp.f(os),pg_temp.f(works),
 (select id from public.booking_fee_evaluations where clinic_id=pg_temp.f(1) and request_id=case when previous=31 then pg_temp.event(10) else pg_temp.f(previous) end),'synthetic correction');
$$;
select lives_ok($$select pg_temp.correct(32,31,81,null)$$,'missing Works evidence does not fail booking');
select is((select outcome from public.booking_fee_evaluations where request_id=pg_temp.f(32)),'hold','contract unknown');
select lives_ok($$select pg_temp.correct(33,32,81,82)$$,'two authoritative exclusions');
select is((select evaluated_yen from public.booking_fee_evaluations where request_id=pg_temp.f(33)),500,'fixture candidate 500 yen');
select lives_ok($$select pg_temp.correct(33,32,81,82)$$,'same request replays');
reset role;
insert into public.booking_contract_evidence select pg_temp.f(83),clinic_id,authority,authority_location,83,'eligible',rule_version,valid_from,valid_until,now(),'active' from public.booking_contract_evidence where id=pg_temp.f(82);
set local role service_role;
select throws_ok($$select pg_temp.correct(34,32,81,83)$$,'YS002','Evaluation revision conflict','out of order correction denied');
select lives_ok($$select pg_temp.correct(34,33,81,83)$$,'verified qualifying contract');
select is((select evaluated_yen from public.booking_fee_evaluations where request_id=pg_temp.f(34)),0,'contract exemption 0 yen');
select throws_ok($$select pg_temp.correct(35,34,81,82)$$,'YS002','Stale contract revision','older authority revision denied');
select throws_ok($$select pg_temp.correct(35,34,81,86)$$,'P0002',null,'cross-tenant contract rejected');
reset role;
insert into public.booking_contract_evidence select pg_temp.f(84),clinic_id,authority,authority_location,84,'eligible',rule_version,valid_from,now()-interval '1 day',now(),'active' from public.booking_contract_evidence where id=pg_temp.f(82);
set local role service_role;
select lives_ok($$select pg_temp.correct(35,34,81,84)$$,'expired eligibility cannot waive');
select is((select outcome from public.booking_fee_evaluations where request_id=pg_temp.f(35)),'hold','expired historical proof held');
select is((select count(*) from public.booking_fee_evaluations where reservation_id=pg_temp.f(10)),5::bigint,'five immutable decisions, one initial evaluation');
select lives_ok($$select pg_temp.correct(36,35,81,null)$$,'missing evidence can hold pending recheck');
select throws_ok($$select pg_temp.correct(37,36,81,83)$$,'YS002','Stale contract revision','missing-evidence intermediate decision cannot restore older eligibility');
reset role;
insert into public.reservation_acquisition_attributions(reservation_id,clinic_id,menu_id,jti,source,surface,listing_consent_id,menu_consent_id,priority_consent_id,proposal_id,proposal_version)
 values(pg_temp.f(12),pg_temp.f(1),pg_temp.f(3),'b202-priority-example-2','priority','web',pg_temp.f(73),pg_temp.f(74),pg_temp.f(75),pg_temp.f(77),'2');
set local role service_role;
select throws_ok($$select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(12),pg_temp.event(12),'fixture',pg_temp.f(81),pg_temp.f(83))$$,'YS002','Stale contract revision','initial evaluation cannot consume superseded proof');
select is((select count(*) from public.reservations where clinic_id=pg_temp.f(1)),3::bigint,'assessment errors leave original appointments intact');
reset role;
insert into public.booking_contract_evidence select pg_temp.f(85),clinic_id,authority,authority_location,85,'eligible',rule_version,valid_from,valid_until,now()+interval '1 day','active' from public.booking_contract_evidence where id=pg_temp.f(82);
set local role service_role;
select lives_ok($$select pg_temp.correct(39,36,81,85)$$,'future observation held');
select is((select outcome from public.booking_fee_evaluations where request_id=pg_temp.f(39)),'hold','future observed evidence does not waive');
reset role;
update public.reservations set is_deleted=true where id=pg_temp.f(12);
set local role service_role;
select lives_ok($$select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(12),pg_temp.event(12),'fixture',pg_temp.f(81),pg_temp.f(84))$$,'deleted confirmed appointment retains reviewable event');
select is((select reason from public.booking_fee_evaluations where request_id=pg_temp.event(12)),'attendance_review','logical deletion suppresses candidate evaluation');
select ok((select bool_and(dry_run) from public.booking_fee_evaluations where clinic_id=pg_temp.f(1)),'all results are dry-run');
reset role;
select throws_ok($$update public.booking_fee_evaluations set evaluated_yen=500 where request_id=pg_temp.f(34)$$,'P0001','Fee evidence is immutable; append a correction','cannot rewrite historical exemption');

-- New confirmations allow independent evaluations without touching the earlier audit chain.
insert into public.reservations(id,clinic_id,menu_id,staff_id,customer_id,start_time,end_time,status,channel)
select pg_temp.f(n),pg_temp.f(1),pg_temp.f(3),pg_temp.f(4),pg_temp.f(5),now()+n*interval '1 day',now()+n*interval '1 day'+interval '30 minutes',
 'confirmed','phone' from generate_series(13,19) n;
insert into public.reservation_acquisition_attributions(reservation_id,clinic_id,menu_id,jti,source,surface,listing_consent_id,menu_consent_id,priority_consent_id,proposal_id,proposal_version)
select pg_temp.f(n),pg_temp.f(1),pg_temp.f(3),'synthetic-priority-'||n,'priority','web',pg_temp.f(73),pg_temp.f(74),
 case when n=15 then pg_temp.f(73) else pg_temp.f(75) end,pg_temp.f(76),'2'
from generate_series(13,19) n;
insert into public.booking_contract_evidence select pg_temp.f(87),clinic_id,authority,authority_location,87,'ineligible',rule_version,valid_from,valid_until,now(),'none'
 from public.booking_contract_evidence where id=pg_temp.f(82);
update public.reservations set status='tentative' where id=pg_temp.f(13);
update public.reservations set status='trial' where id=pg_temp.f(14);
set local role service_role;
select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(n),pg_temp.event(n),'fixture',pg_temp.f(81),pg_temp.f(87)) from generate_series(13,15) n;
select is((select reason from public.booking_fee_evaluations where request_id=pg_temp.event(13)),'attendance_review','tentative cannot be a fee candidate');
select is((select reason from public.booking_fee_evaluations where request_id=pg_temp.event(14)),'attendance_review','trial cannot be a fee candidate');
select is((select reason from public.booking_fee_evaluations where request_id=pg_temp.event(15)),'priority_consent_unverified','listing consent cannot stand in for priority consent');
select throws_ok($$select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(16),pg_temp.f(90),'fixture')$$,
 'YS002','Invalid evaluation request ID','initial evaluation must use its own confirmation event ID');
select throws_ok($$select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(11),pg_temp.event(17),'fixture',null,null,
 (select id from public.booking_fee_evaluations where request_id=pg_temp.event(11)),'review')$$,
 'YS002','Invalid evaluation request ID','correction cannot consume another reservation confirmation event ID');
select throws_ok($$select public.evaluate_booking_fee_v1(pg_temp.f(2),pg_temp.f(18),pg_temp.event(18),'fixture')$$,'P0002',null,'clinic mismatch cannot evaluate an event');
reset role;
update public.yoi_salon_listing_consents set revoked_at=clock_timestamp() where id=pg_temp.f(75);
update public.yoi_salon_listings set verified_owner_id=pg_temp.f(79),published=false where clinic_id=pg_temp.f(1);
set local role service_role;
select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(16),pg_temp.event(16),'fixture',pg_temp.f(81),pg_temp.f(87));
select is((select evaluated_yen from public.booking_fee_evaluations where request_id=pg_temp.event(16)),500,'later consent withdrawal and new owner do not rewrite a verified acquisition');
reset role;
-- A later subscription that starts after confirmation cannot waive the fee.
insert into public.booking_contract_evidence select pg_temp.f(88),clinic_id,authority,authority_location,88,'eligible',rule_version,now()+interval '1 day',valid_until,now(),'active'
 from public.booking_contract_evidence where id=pg_temp.f(82);
set local role service_role;
select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(17),pg_temp.event(17),'fixture',pg_temp.f(81),pg_temp.f(88));
select is((select outcome from public.booking_fee_evaluations where request_id=pg_temp.event(17)),'hold','post-confirmation membership cannot supply a waiver');
select lives_ok($$select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(17),pg_temp.f(91),'fixture',pg_temp.f(81),pg_temp.f(87),
 (select id from public.booking_fee_evaluations where request_id=pg_temp.event(17)),'proof effective at confirmation')$$,'a later enrollment does not invalidate an older proof effective at the basis time');
select is((select evaluated_yen from public.booking_fee_evaluations where request_id=pg_temp.f(91)),500,'explicit correction applies contracts effective at the original confirmation');
reset role;
insert into public.booking_contract_evidence select pg_temp.f(89),clinic_id,authority,authority_location,89,'eligible',rule_version,valid_from,valid_until,now(),'trialing'
 from public.booking_contract_evidence where id=pg_temp.f(82);
set local role service_role;
select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(18),pg_temp.event(18),'fixture',pg_temp.f(81),pg_temp.f(89));
select is((select outcome from public.booking_fee_evaluations where request_id=pg_temp.event(18)),'hold','unsettled trial status cannot prove an exemption');
reset role;
insert into public.booking_contract_evidence select pg_temp.f(92),clinic_id,authority,authority_location,90,'unknown',rule_version,valid_from,valid_until,now(),'active'
 from public.booking_contract_evidence where id=pg_temp.f(82);
set local role service_role;
select public.evaluate_booking_fee_v1(pg_temp.f(1),pg_temp.f(19),pg_temp.event(19),'fixture',pg_temp.f(81),pg_temp.f(92));
select is((select outcome from public.booking_fee_evaluations where request_id=pg_temp.event(19)),'hold','active status alone is not authoritative eligibility or payment evidence');
reset role;
select ok(not exists (
 select 1 from (values ('anon'),('authenticated')) r(role)
 cross join (values ('booking_confirmation_events'),('booking_fee_policies'),('booking_contract_evidence'),('booking_fee_evaluations')) t(rel)
 where has_table_privilege(r.role,'public.'||t.rel,'select,insert,update,delete,truncate')
), 'public clients cannot read or write booking fee history or authority evidence');
select ok(not has_table_privilege('authenticated','public.reservation_acquisition_attributions','insert')
 and not has_table_privilege('anon','public.reservation_acquisition_attributions','insert'), 'clients cannot forge booking attribution');
select ok(not exists (
 select from (values ('booking_confirmation_events'),('booking_fee_policies'),('booking_contract_evidence'),('booking_fee_evaluations')) t(rel)
 where has_table_privilege('service_role','public.'||t.rel,'insert,update,delete,truncate')
), 'service role writes evaluations only through the RPC and cannot rewrite contract evidence');
select * from finish();
rollback;
