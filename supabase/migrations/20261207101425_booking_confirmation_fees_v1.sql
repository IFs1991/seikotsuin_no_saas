-- #202. Spec: docs/stabilization/spec-booking-confirmation-fees-v1.md
begin;
-- Only new reservations enroll. Existing rows and their historical states are
-- deliberately absent. Enrollment contains no patient or schedule details.
create table app_private.booking_confirmation_cohort_v1 (
  reservation_id uuid primary key,
  clinic_id uuid not null,
  foreign key(reservation_id,clinic_id) references public.reservations(id,clinic_id) on delete cascade
);
revoke all on app_private.booking_confirmation_cohort_v1 from public,anon,authenticated,service_role;
create table public.booking_confirmation_events (
  reservation_id uuid primary key,
  clinic_id uuid not null,
  event_id uuid unique not null default gen_random_uuid(),
  first_confirmed_at timestamptz not null default clock_timestamp(),
  unique(reservation_id,clinic_id),
  foreign key(reservation_id,clinic_id) references public.reservations(id,clinic_id)
);
create function app_private.capture_first_confirmation_v1() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    insert into app_private.booking_confirmation_cohort_v1 values(new.id,new.clinic_id);
  end if;
  if new.status='confirmed' and new.is_deleted is not true then
    insert into public.booking_confirmation_events(reservation_id,clinic_id)
    select reservation_id,clinic_id from app_private.booking_confirmation_cohort_v1 where reservation_id=new.id and clinic_id=new.clinic_id
    on conflict(reservation_id) do nothing;
  end if;
  return new;
end; $$;
revoke all on function app_private.capture_first_confirmation_v1() from public,anon,authenticated,service_role;
create trigger booking_first_confirmation_v1 after insert or update of status,is_deleted on public.reservations
for each row execute function app_private.capture_first_confirmation_v1();

create table public.booking_fee_policies (
  version text primary key,
  base_yen integer not null default 500 check(base_yen=500),
  basis text not null check(basis in ('undecided','first_confirmed')),
  tax_rule text not null check(tax_rule in ('undecided','fixture-v1')),
  cancellation_rule text not null check(cancellation_rule in ('undecided','fixture-v1')),
  no_show_rule text not null check(no_show_rule in ('undecided','fixture-v1')),
  customer_rule text not null check(customer_rule in ('undecided','fixture-v1')),
  contract_rule text not null check(contract_rule in ('undecided','fixture-v1')),
  dry_run boolean not null default true check(dry_run)
);
insert into public.booking_fee_policies(version,basis,tax_rule,cancellation_rule,no_show_rule,customer_rule,contract_rule)
values('pilot-undecided-v1','undecided','undecided','undecided','undecided','undecided','undecided');
-- Trusted adapters import point-in-time decisions for the mapped OS clinic.
-- A missing or stale snapshot never means "no contract".
create table public.booking_contract_evidence (
  id uuid primary key,
  clinic_id uuid not null references public.clinics(id),
  authority text not null check(authority in ('os','works')),
  authority_location text not null check(length(trim(authority_location))>0),
  revision bigint not null check(revision>=0),
  decision text not null check(decision in ('eligible','ineligible','unknown')),
  rule_version text not null,
  valid_from timestamptz not null,
  valid_until timestamptz not null check(valid_until>valid_from),
  observed_at timestamptz not null,
  contract_status text not null check(length(trim(contract_status)) between 1 and 64),
  unique(id,clinic_id),
  unique(clinic_id,authority,authority_location,rule_version,revision)
);
create table public.booking_fee_evaluations (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null,
  reservation_id uuid not null,
  request_id uuid not null,
  supersedes_id uuid unique,
  review_reason text,
  policy_version text not null references public.booking_fee_policies,
  os_evidence_id uuid,
  works_evidence_id uuid,
  first_confirmed_at timestamptz not null,
  basis_at timestamptz,
  evaluated_at timestamptz not null default clock_timestamp(),
  base_yen integer not null check(base_yen=500),
  evaluated_yen integer,
  outcome text not null check(outcome in ('candidate','exempt','excluded','hold')),
  reason text not null,
  dry_run boolean not null default true check(dry_run),
  unique(clinic_id,request_id),
  unique(id,reservation_id,clinic_id),
  foreign key(reservation_id,clinic_id) references public.booking_confirmation_events(reservation_id,clinic_id),
  foreign key(supersedes_id,reservation_id,clinic_id) references public.booking_fee_evaluations(id,reservation_id,clinic_id),
  foreign key(os_evidence_id,clinic_id) references public.booking_contract_evidence(id,clinic_id),
  foreign key(works_evidence_id,clinic_id) references public.booking_contract_evidence(id,clinic_id),
  check ((outcome='hold' and evaluated_yen is null) or (outcome='candidate' and evaluated_yen is not distinct from 500)
    or (outcome in ('exempt','excluded') and evaluated_yen is not distinct from 0)),
  check ((supersedes_id is null and review_reason is null) or
    (supersedes_id is not null and review_reason is not null and length(trim(review_reason)) between 1 and 200))
);
create unique index booking_fee_initial_once on public.booking_fee_evaluations(reservation_id) where supersedes_id is null;
create index booking_fee_evaluation_history on public.booking_fee_evaluations(reservation_id,clinic_id,evaluated_at);
create index booking_fee_evaluation_correction_idx on public.booking_fee_evaluations(supersedes_id,reservation_id,clinic_id)
  where supersedes_id is not null;
create index booking_confirmations_by_clinic on public.booking_confirmation_events(clinic_id,first_confirmed_at);
create index booking_fee_evaluations_policy_idx on public.booking_fee_evaluations(policy_version);
create index booking_fee_evaluations_os_evidence_idx on public.booking_fee_evaluations(os_evidence_id,clinic_id) where os_evidence_id is not null;
create index booking_fee_evaluations_works_evidence_idx on public.booking_fee_evaluations(works_evidence_id,clinic_id) where works_evidence_id is not null;
create function app_private.keep_booking_fee_history_v1() returns trigger language plpgsql set search_path='' as $$
begin raise exception 'Fee evidence is immutable; append a correction'; end; $$;
revoke all on function app_private.keep_booking_fee_history_v1() from public,anon,authenticated,service_role;
do $$ declare rel text; begin
 foreach rel in array array['booking_confirmation_events','booking_fee_policies','booking_contract_evidence','booking_fee_evaluations'] loop
  execute format('alter table public.%I enable row level security',rel);
  execute format('revoke all on public.%I from public,anon,authenticated,service_role',rel);
  execute format('grant select on public.%I to service_role',rel);
  execute format('create trigger keep_fee_history before update or delete on public.%I for each row execute function app_private.keep_booking_fee_history_v1()',rel);
 end loop;
end; $$;

create function public.evaluate_booking_fee_v1(p_clinic uuid,p_reservation uuid,p_request uuid,p_policy text,
 p_os uuid default null,p_works uuid default null,p_supersedes uuid default null,p_reason text default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 evt public.booking_confirmation_events;
 policy public.booking_fee_policies;
 prev public.booking_fee_evaluations;
 os public.booking_contract_evidence;
 works public.booking_contract_evidence;
 evaluated uuid;
 origin text;
 consent_verified boolean;
 booking_status text;
 removed boolean;
 outcome text:='hold';
 reason text:='policy_undecided';
 amount integer;
 basis_at timestamptz;
 evaluated_at timestamptz;
begin
 select * into strict evt from public.booking_confirmation_events where clinic_id=p_clinic and reservation_id=p_reservation for update;
 if p_request is null or (p_supersedes is null and p_request<>evt.event_id)
    or (p_supersedes is not null and exists(select 1 from public.booking_confirmation_events where event_id=p_request)) then
  raise exception 'Invalid evaluation request ID' using errcode='YS002';
 end if;
 select * into prev from public.booking_fee_evaluations where clinic_id=p_clinic and request_id=p_request;
 if found then
  if (prev.reservation_id,prev.policy_version,prev.os_evidence_id,prev.works_evidence_id,prev.supersedes_id,prev.review_reason)
    is distinct from (p_reservation,p_policy,p_os,p_works,p_supersedes,p_reason) then raise exception 'Evaluation operation conflict' using errcode='YS002'; end if;
  return prev.id;
 end if;
 select * into prev from public.booking_fee_evaluations e where e.clinic_id=p_clinic and e.reservation_id=p_reservation
   and not exists(select 1 from public.booking_fee_evaluations correction where correction.supersedes_id=e.id);
 if prev.id is distinct from p_supersedes then raise exception 'Evaluation revision conflict' using errcode='YS002'; end if;
 select * into strict policy from public.booking_fee_policies where version=p_policy;
 if p_os is not null then select * into strict os from public.booking_contract_evidence where id=p_os and authority='os' and clinic_id=p_clinic; end if;
 if p_works is not null then select * into strict works from public.booking_contract_evidence where id=p_works and authority='works' and clinic_id=p_clinic; end if;
 -- Validate the authorization that was recorded with the reservation. Later
 -- revocation or a change of listing owner does not rewrite that history.
 select a.source,lc.purpose='listing' and mc.purpose='menu' and pc.purpose='priority'
   and lc.owner_id=mc.owner_id and lc.owner_id=pc.owner_id
   and lc.granted_at<=a.recorded_at and (lc.revoked_at is null or a.recorded_at<lc.revoked_at)
   and mc.granted_at<=a.recorded_at and (mc.revoked_at is null or a.recorded_at<mc.revoked_at)
   and pc.granted_at<=a.recorded_at and (pc.revoked_at is null or a.recorded_at<pc.revoked_at)
 into origin,consent_verified
 from public.reservation_acquisition_attributions a
 left join public.yoi_salon_listing_consents lc on (lc.id,lc.clinic_id)=(a.listing_consent_id,a.clinic_id)
 left join public.yoi_salon_listing_consents mc on (mc.id,mc.clinic_id,mc.menu_id)=(a.menu_consent_id,a.clinic_id,a.menu_id)
 left join public.yoi_salon_listing_consents pc on (pc.id,pc.clinic_id)=(a.priority_consent_id,a.clinic_id)
 where a.clinic_id=p_clinic and a.reservation_id=p_reservation;
 select r.status::text,r.is_deleted into booking_status,removed from public.reservations r where r.clinic_id=p_clinic and r.id=p_reservation;
 basis_at:=case when policy.basis='first_confirmed' then evt.first_confirmed_at end;
 evaluated_at:=clock_timestamp();
 if origin is distinct from 'priority' then outcome:='excluded';reason:='no_verified_priority';amount:=0;
 elsif consent_verified is not true then reason:='priority_consent_unverified';
 elsif basis_at is null or 'undecided' in (policy.tax_rule,policy.cancellation_rule,policy.no_show_rule,policy.customer_rule,policy.contract_rule) then
  reason:='policy_undecided';
 elsif removed is true or booking_status not in ('confirmed','arrived','completed') then reason:='attendance_review';
 else
  -- Validate against the authority history even on the first evaluation and
  -- after a correction that intentionally omitted evidence.
  if exists(
    select 1 from public.booking_contract_evidence supplied
    join public.booking_contract_evidence newer on newer.clinic_id=supplied.clinic_id
      and newer.authority=supplied.authority and newer.authority_location=supplied.authority_location
      and newer.rule_version=supplied.rule_version and newer.revision>supplied.revision
    where supplied.id in (p_os,p_works) and newer.valid_from<=basis_at and newer.observed_at<=evaluated_at
  ) then raise exception 'Stale contract revision' using errcode='YS002'; end if;
  -- Only the synthetic fixture rule settles active or absent contracts.
  -- An active status alone provides no entitlement decision or payment proof.
  if os.observed_at>evaluated_at or os.valid_from>basis_at or os.valid_until<=basis_at or os.rule_version<>policy.contract_rule
    or os.contract_status not in ('active','none') or (os.decision='eligible' and os.contract_status<>'active')
    then os.decision:='unknown'; end if;
  if works.observed_at>evaluated_at or works.valid_from>basis_at or works.valid_until<=basis_at or works.rule_version<>policy.contract_rule
    or works.contract_status not in ('active','none') or (works.decision='eligible' and works.contract_status<>'active')
    then works.decision:='unknown'; end if;
  if os.decision='eligible' or works.decision='eligible' then outcome:='exempt';reason:='qualified_contract';amount:=0;
  elsif os.decision='ineligible' and works.decision='ineligible' then outcome:='candidate';reason:='priority_confirmed';amount:=500;
  else reason:='contract_unknown'; end if;
 end if;
 insert into public.booking_fee_evaluations(clinic_id,reservation_id,request_id,supersedes_id,review_reason,policy_version,
   os_evidence_id,works_evidence_id,first_confirmed_at,basis_at,evaluated_at,base_yen,evaluated_yen,outcome,reason)
 values(p_clinic,p_reservation,p_request,p_supersedes,p_reason,p_policy,p_os,p_works,evt.first_confirmed_at,basis_at,evaluated_at,policy.base_yen,amount,outcome,reason)
 returning id into evaluated;
 return evaluated;
end; $$;
revoke all on function public.evaluate_booking_fee_v1(uuid,uuid,uuid,text,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.evaluate_booking_fee_v1(uuid,uuid,uuid,text,uuid,uuid,uuid,text) to service_role;
commit;
