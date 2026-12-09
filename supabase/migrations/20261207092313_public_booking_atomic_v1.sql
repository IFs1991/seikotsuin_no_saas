-- Issue #200. Spec: docs/stabilization/spec-public-booking-atomic-v1.md
begin;

do $$
begin
  if not exists (select 1 from pg_trigger where tgrelid='public.reservation_notifications'::regclass
      and tgname='reservation_notification_durable_enqueue' and tgenabled in ('O','A')
      and tgfoid='app_private.persist_reservation_notification_outbox()'::regprocedure) then
    raise exception 'Apply and verify the notification durability migration before booking v1';
  end if;
end;
$$;

create table public.public_booking_requests (
  clinic_id uuid not null,
  key_digest text not null check (key_digest ~ '^[0-9a-f]{64}$'),
  request_digest text not null check (request_digest ~ '^[0-9a-f]{64}$'),
  line_generation uuid,
  reservation_id uuid not null unique,
  response jsonb not null,
  created_at timestamptz not null default now(),
  primary key (clinic_id, key_digest),
  foreign key (reservation_id, clinic_id) references public.reservations(id, clinic_id),
  foreign key (clinic_id, line_generation) references public.clinic_line_credential_generations(clinic_id,id)
);
create index public_booking_requests_reservation_clinic_idx
  on public.public_booking_requests (reservation_id, clinic_id);
create index public_booking_requests_clinic_generation_idx
  on public.public_booking_requests (clinic_id, line_generation)
  where line_generation is not null;
alter table public.public_booking_requests enable row level security;
revoke all on public.public_booking_requests from public, anon, authenticated, service_role;
grant select, insert on public.public_booking_requests to service_role;

-- All schedule writers participate, including direct Data API mutations. Acquire
-- both clinic locks in UUID order if a privileged writer moves a row.
create function app_private.serialize_booking_schedule_v1() returns trigger
language plpgsql security invoker set search_path='' as $$
declare
  scope uuid;
begin
  if tg_table_name='staff_clinic_memberships' then
    perform pg_advisory_xact_lock(hashtextextended('booking:memberships',0));
  else
    for scope in select distinct id from unnest(array[
      case when tg_op<>'INSERT' then old.clinic_id end,
      case when tg_op<>'DELETE' then new.clinic_id end]) id where id is not null order by id loop
      perform pg_advisory_xact_lock(hashtextextended('booking:'||scope::text,0));
    end loop;
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function app_private.serialize_booking_schedule_v1() from public, anon, authenticated;
do $$
declare
  relation text;
begin
  foreach relation in array array['resources','menus','clinic_settings','blocks','staff_shifts','staff_clinic_memberships','reservations'] loop
    execute format('create trigger booking_schedule_lock_v1 before insert or update or delete on public.%I
      for each row execute function app_private.serialize_booking_schedule_v1()',relation);
  end loop;
end;
$$;

-- An internal writer arriving second must also respect a committed public
-- reservation's occupied interval. Manual-to-manual rules stay in the GiST.
create function app_private.protect_public_booking_interval_v1() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.is_deleted is true or new.status in ('cancelled','no_show') then return new; end if;
  -- A status change such as check-in keeps an already occupied slot. A later
  -- menu buffer edit must not prevent finishing that visit.
  if tg_op='UPDATE' and old.is_deleted is not true and old.status not in ('cancelled','no_show')
     and (old.clinic_id,old.staff_id,old.menu_id,old.start_time,old.end_time) is not distinct from
         (new.clinic_id,new.staff_id,new.menu_id,new.start_time,new.end_time) then
    return new;
  end if;
  if exists (
    select 1 from public.reservations booked
    join public.menus bm on bm.id=booked.menu_id and bm.clinic_id=booked.clinic_id
    join public.menus nm on nm.id=new.menu_id and nm.clinic_id=new.clinic_id
    where booked.clinic_id=new.clinic_id and booked.staff_id=new.staff_id and booked.id<>new.id
      and exists (select 1 from public.public_booking_requests receipt
        where receipt.clinic_id=new.clinic_id and receipt.reservation_id in (new.id,booked.id))
      and booked.is_deleted is not true and booked.status not in ('cancelled','no_show')
      and booked.start_time-make_interval(mins=>greatest(0,bm.buffer_before_minutes)) <
          new.end_time+make_interval(mins=>greatest(0,nm.buffer_after_minutes))
      and booked.end_time+make_interval(mins=>greatest(0,bm.buffer_after_minutes)) >
          new.start_time-make_interval(mins=>greatest(0,nm.buffer_before_minutes))
  ) then raise exception 'SLOT_UNAVAILABLE' using errcode='23P01'; end if;
  return new;
end;
$$;
revoke all on function app_private.protect_public_booking_interval_v1() from public, anon, authenticated;
create trigger booking_validate_interval_v1 after insert or update of clinic_id,staff_id,menu_id,start_time,end_time,status,is_deleted
  on public.reservations for each row execute function app_private.protect_public_booking_interval_v1();

create function public.get_public_booking_replay_v1(p_clinic uuid,p_key text,p_digest text,p_generation uuid default null)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  receipt public.public_booking_requests;
begin
  if p_generation is not null then
    perform 1 from public.clinic_line_credentials c join public.clinic_feature_flags f using(clinic_id)
      where c.clinic_id=p_clinic and c.is_active and c.credential_generation_id=p_generation
      and f.line_booking_enabled and c.provider_identity_verified_at is not null
      and nullif(trim(c.login_channel_id),'') is not null and nullif(trim(c.liff_id),'') is not null for share of c,f;
    if not found then raise exception 'IDENTITY_CHANGED' using errcode='YS007'; end if;
  end if;
  select * into receipt from public.public_booking_requests
    where clinic_id=p_clinic and key_digest=p_key;
  if not found then return null; end if;
  if receipt.request_digest is distinct from p_digest or receipt.line_generation is distinct from p_generation then
    raise exception 'IDEMPOTENCY_CONFLICT' using errcode='YS002';
  end if;
  return receipt.response;
end;
$$;

-- Both public search and insertion use this predicate. Equipment, shared staff and
-- capacity > 1 require a capacity model beyond the clinic/resource GiST constraint.
create function app_private.public_booking_options_v1(catalog jsonb, ids text[]) returns jsonb
language plpgsql immutable security invoker set search_path='' as $$
declare
  wanted text;
  matches jsonb;
  opt jsonb;
  selected jsonb := '[]';
begin
  if cardinality(ids)>20 or cardinality(ids)<>(select count(distinct id) from unnest(ids) id) then
    raise exception 'OPTION_CHANGED' using errcode='YS008';
  end if;
  foreach wanted in array coalesce(ids,'{}') loop
    select jsonb_agg(value) into matches from jsonb_array_elements(catalog)
      where value->>'id'=wanted and coalesce(value->'isActive','true')='true';
    if jsonb_array_length(matches) is distinct from 1 then raise exception 'OPTION_CHANGED' using errcode='YS008'; end if;
    opt:=matches->0;
    selected:=selected||jsonb_build_object('optionId',wanted,'name',opt->>'name',
      'priceDelta',coalesce((opt->>'priceDelta')::numeric,0),'durationDeltaMinutes',coalesce((opt->>'durationDeltaMinutes')::integer,0));
  end loop;
  return selected;
end;
$$;
revoke all on function app_private.public_booking_options_v1(jsonb,text[]) from public,anon,authenticated;
grant execute on function app_private.public_booking_options_v1(jsonb,text[]) to service_role;

create function public.public_booking_candidates_v1(p_clinic uuid,p_menu uuid,p_starts timestamptz[],p_options text[] default '{}')
returns table(slot_start timestamptz, resource_id uuid)
language sql stable security invoker set search_path = '' as $$
  with slots as (
    select t as start_at, t + make_interval(mins => m.duration_minutes + coalesce((select sum((opt->>'durationDeltaMinutes')::integer)::integer
      from jsonb_array_elements(app_private.public_booking_options_v1(m.options,p_options)) opt),0)) as end_at,
      m.buffer_before_minutes as before_minutes, m.buffer_after_minutes as after_minutes
    from unnest(p_starts) t
    join public.menus m on m.clinic_id=p_clinic and m.id=p_menu and m.is_active and m.is_public and m.is_deleted=false
    where m.duration_minutes > 0 and coalesce(m.max_concurrent,1)=1
      and coalesce(cardinality(m.equipment_required),0)=0 and not coalesce(m.requires_room,false)
      and nullif(m.requires_device,'') is null and coalesce(cardinality(m.required_qualifications),0)=0
      and m.max_sessions_per_day is null
  ), periods as (
    select *, start_at - make_interval(mins => coalesce(before_minutes,0)) as occupied_from,
      end_at + make_interval(mins => coalesce(after_minutes,0)) as occupied_to
    from slots where coalesce(before_minutes,0)>=0 and coalesce(after_minutes,0)>=0
  )
  select s.start_at, r.id from periods s
  join public.resources r on r.clinic_id=p_clinic and r.type='staff' and r.is_active
    and r.is_bookable and r.is_deleted=false and coalesce(r.max_concurrent,1)=1
    and p_menu::text=any(r.supported_menus::text[])
  where cardinality(p_starts)<=4032 and s.end_at>s.start_at
    and (s.occupied_from at time zone 'Asia/Tokyo')::date=(s.occupied_to at time zone 'Asia/Tokyo')::date
    and to_char(s.occupied_from at time zone 'Asia/Tokyo','HH24:MI') >=
      r.working_hours -> lower(to_char(s.start_at at time zone 'Asia/Tokyo','FMDay')) ->> 'start'
    and to_char(s.occupied_to at time zone 'Asia/Tokyo','HH24:MI') <=
      r.working_hours -> lower(to_char(s.start_at at time zone 'Asia/Tokyo','FMDay')) ->> 'end'
    and exists (select 1 from public.staff_shifts sh where sh.clinic_id=p_clinic
      and sh.staff_id=r.id and sh.status='confirmed' and sh.assignment_type='regular'
      and sh.start_time<=s.occupied_from and sh.end_time>=s.occupied_to)
    and not exists (select 1 from public.staff_clinic_memberships m
      where m.resource_id=r.id and (m.clinic_id<>p_clinic or m.membership_type='blocked' or exists (
        select 1 from public.staff_clinic_memberships other where other.staff_profile_id=m.staff_profile_id
          and other.clinic_id<>p_clinic and other.membership_type<>'blocked')))
    and not exists (
      select 1 from public.blocks b where b.clinic_id=p_clinic and b.resource_id=r.id
        and b.is_active and b.is_deleted is not true and b.start_time<s.occupied_to
        and case
          when nullif(b.recurrence_rule,'') is null then b.end_time>s.occupied_from
          when b.recurrence_rule ~ '^FREQ=WEEKLY;COUNT=([1-9]|[1-4][0-9]|5[0-2])$' then
            -- Latest occurrence before the exclusive slot end, capped at the last
            -- occurrence generated by the booking calendar (1–52 JST weeks).
            least(
              date_bin(interval '168 hours',s.occupied_to-interval '1 microsecond',b.start_time),
              b.start_time + interval '168 hours' * (split_part(b.recurrence_rule,'=',3)::integer-1)
            ) + (b.end_time-b.start_time) > s.occupied_from
          else true -- An unsupported active series cannot establish public availability.
        end
    )
    and not exists (select 1 from public.reservations x join public.menus xm on xm.id=x.menu_id and xm.clinic_id=x.clinic_id
      where x.clinic_id=p_clinic and x.staff_id=r.id and x.is_deleted is not true and x.status not in ('cancelled','no_show')
        and x.start_time - make_interval(mins => greatest(0,xm.buffer_before_minutes)) < s.occupied_to
        and x.end_time + make_interval(mins => greatest(0,xm.buffer_after_minutes)) > s.occupied_from);
$$;

create function public.create_public_reservation_v1(p_clinic uuid, p_key text, p_digest text, p_booking jsonb)
returns jsonb language plpgsql security invoker set search_path = '' set lock_timeout = '3s' as $$
declare
  v_menu public.menus;
  v_staff public.resources;
  v_customer public.customers;
  v_reservation public.reservations;
  v_calendar jsonb;
  v_hours jsonb;
  v_form jsonb;
  v_clinic_name text;
  v_requested uuid := (p_booking->>'staff_id')::uuid;
  v_start timestamptz := (p_booking->>'start_time')::timestamptz;
  v_end timestamptz;
  v_generation uuid := (p_booking->>'generation')::uuid;
  v_line text := p_booking->>'line_user_id';
  v_campaign uuid;
  v_recipient uuid;
  v_response jsonb;
  v_fee numeric;
  v_ids text[] := array(select jsonb_array_elements_text(p_booking->'option_ids'));
  v_options jsonb;
  v_option_price numeric;
  v_total numeric;
  v_status text;
  v_channel text := case when v_generation is null then 'web' else 'line' end;
  v_clinic_email text;
  v_payload jsonb;
  v_dedupe text;
  v_ts text;
  v_line_enabled boolean;
  v_patient_email text;
begin
  perform pg_advisory_xact_lock(hashtextextended('booking:'||p_clinic::text,0));
  v_response := public.get_public_booking_replay_v1(p_clinic,p_key,p_digest,v_generation);
  if v_response is not null then return v_response; end if;
  if (v_generation is null) <> (v_line is null) or nullif(trim(p_booking->>'name'),'') is null then
    raise exception 'INVALID_IDENTITY' using errcode='YS005';
  end if;
  select name into strict v_clinic_name from public.clinics where id=p_clinic and is_active for share;
  -- The server validates hours and intake against the exact settings supplied here.
  -- Hold configuration stable from this comparison through commit.
  perform pg_advisory_xact_lock_shared(hashtextextended('booking:memberships',0));
  select settings into v_calendar from public.clinic_settings where clinic_id=p_clinic and category='booking_calendar';
  select settings into v_hours from public.clinic_settings where clinic_id=p_clinic and category='clinic_hours';
  select settings into v_form from public.clinic_settings where clinic_id=p_clinic and category='booking_form';
  if v_calendar->'allowOnlineBooking' is distinct from 'true'::jsonb or v_hours is null
     or v_hours is distinct from p_booking->'hours' or v_calendar is distinct from p_booking->'calendar'
     or coalesce(v_form,'null'::jsonb) is distinct from p_booking->'form' then
    raise exception 'SETTINGS_CHANGED' using errcode='YS008';
  end if;
  select * into v_menu from public.menus where id=(p_booking->>'menu_id')::uuid and clinic_id=p_clinic
    and is_active and is_public and is_deleted=false for share;
  if not found then raise exception 'MENU_UNAVAILABLE' using errcode='YS003'; end if;
  v_options := app_private.public_booking_options_v1(v_menu.options,v_ids);
  select coalesce(sum((o->>'priceDelta')::numeric),0),
    v_start+make_interval(mins=>v_menu.duration_minutes+coalesce(sum((o->>'durationDeltaMinutes')::integer)::integer,0))
    into v_option_price,v_end from jsonb_array_elements(v_options) o;
  if v_start <= clock_timestamp() or v_end is distinct from (p_booking->>'end_time')::timestamptz then
    raise exception 'TIME_CHANGED' using errcode='YS008';
  end if;
  select r.* into v_staff from public.public_booking_candidates_v1(p_clinic,v_menu.id,array[v_start],v_ids) c
    join public.resources r on r.id=c.resource_id and r.clinic_id=p_clinic
    where v_requested is null or r.id=v_requested
    order by (select count(*) from public.reservations x where x.clinic_id=p_clinic and x.staff_id=r.id
      and x.is_deleted is not true and x.status not in ('cancelled','no_show')
      and (x.start_time at time zone 'Asia/Tokyo')::date=(v_start at time zone 'Asia/Tokyo')::date),
      r.display_order nulls last, r.created_at, r.id limit 1 for share of r;
  if not found then raise exception 'SLOT_UNAVAILABLE' using errcode='YS001'; end if;
  v_fee := case when v_requested is null then 0 else coalesce(v_staff.nomination_fee,0) end;
  v_total := v_menu.price + v_fee + v_option_price;
  -- Reject invalid masters even if another component offsets them. The snapshot
  -- must fit reservations.price numeric(10,2) without rounding the agreed total.
  if v_menu.price is null or v_menu.price < 0
     or coalesce(v_staff.nomination_fee,0) not between 0 and 99999999.99
     or v_total not between 0 and 99999999.99 or v_total <> round(v_total,2)
     or (p_booking->>'expected_price')::numeric is distinct from v_total then
    raise exception 'PRICE_CHANGED' using errcode='YS008';
  end if;
  if v_line is not null then
    select * into v_customer from public.customers where clinic_id=p_clinic and line_user_id=v_line
      and line_credential_generation_id=v_generation and is_deleted=false for update;
  end if;
  if v_customer.id is null then
    if v_line is not null and exists(select 1 from public.customers where clinic_id=p_clinic and line_user_id=v_line) then
      raise exception 'IDENTITY_CHANGED' using errcode='YS007';
    end if;
    insert into public.customers (clinic_id,name,phone,email,line_user_id,line_credential_generation_id,line_display_name)
    values (p_clinic,p_booking->>'name',coalesce(p_booking->>'phone',''),nullif(p_booking->>'email',''),v_line,v_generation,p_booking->>'display_name')
    returning * into v_customer;
  end if;
  select id,campaign_id into v_recipient,v_campaign from public.patient_outreach_recipients
    where clinic_id=p_clinic and campaign_id=(p_booking->>'campaign_id')::uuid
      and customer_id=v_customer.id and booked_reservation_id is null limit 1 for update;
  v_status := case when v_calendar->'autoConfirm'='true'::jsonb then 'confirmed' else 'unconfirmed' end;
  insert into public.reservations (clinic_id,menu_id,customer_id,staff_id,start_time,end_time,status,channel,notes,
    intake_responses,campaign_id,is_staff_requested,staff_nomination_fee,price,selected_options)
  values (p_clinic,v_menu.id,v_customer.id,v_staff.id,v_start,v_end,v_status,v_channel,p_booking->>'notes',
    p_booking->'intake',v_campaign,v_requested is not null,v_fee,v_total,v_options) returning * into v_reservation;
  if v_recipient is not null then
    update public.patient_outreach_recipients set booked_reservation_id=v_reservation.id
      where id=v_recipient and clinic_id=p_clinic and booked_reservation_id is null;
  end if;
  v_response := jsonb_build_object('reservation_id',v_reservation.id,'clinic_name',v_clinic_name,'menu_name',v_menu.name,
    'start_time',v_start,'end_time',v_end,'status',v_status,'resource_id',v_staff.id,'is_staff_requested',v_requested is not null);
  insert into public.public_booking_requests (clinic_id,key_digest,request_digest,line_generation,reservation_id,response)
  values (p_clinic,p_key,p_digest,v_generation,v_reservation.id,v_response);
  v_ts := to_json(v_reservation.updated_at)#>>'{}';
  v_patient_email := coalesce(nullif(v_customer.email,''),nullif(p_booking->>'email',''));
  v_payload := jsonb_build_object('customerName',p_booking->>'name','clinicName',v_clinic_name,'menuName',v_menu.name,
    'staffName',v_staff.name,'startTime',v_start,'endTime',v_end);
  select coalesce(s.settings#>'{channels,lineEnabled}',s.settings->'lineEnabled')='true'::jsonb and f.line_notification_enabled
    into v_line_enabled from public.clinic_settings s join public.clinic_feature_flags f using (clinic_id)
    where s.clinic_id=p_clinic and s.category='communication';
  if v_line is not null and v_line_enabled and p_booking->'line_ready'='true'::jsonb then
    insert into public.reservation_notifications(clinic_id,reservation_id,notification_type,channel,status,detail)
    values (p_clinic,v_reservation.id,'received','line','claimed',jsonb_build_object('enqueue',jsonb_build_object(
      'version',1,'customer_id',v_customer.id,'line_user_id',v_line,'dedupe_timestamp',v_ts,
      'payload',jsonb_strip_nulls(jsonb_build_object(
        'text',concat_ws(chr(10),p_booking->>'name'||'様',v_clinic_name||'です。','予約を受け付けました。',
          '日時: '||v_start,'メニュー: '||v_menu.name,'担当: '||v_staff.name,'確認URL: '||(p_booking->>'my_page_url')),
        'confirmationUrl',p_booking->>'my_page_url',
        'fallbackEmail',case when v_patient_email is not null then jsonb_build_object(
          'clinicId',p_clinic,'reservationId',v_reservation.id,'customerId',v_customer.id,'toEmail',v_patient_email,
          'notificationType','received','templateType','reservation_created','payload',v_payload,'dedupeTimestamp',v_ts) end)))));
  elsif v_patient_email is not null then
    v_dedupe := 'reservation_created:'||v_reservation.id||':'||v_ts;
    insert into public.reservation_notifications(clinic_id,reservation_id,notification_type,channel,status,detail)
    values (p_clinic,v_reservation.id,'received','email','claimed',jsonb_build_object('enqueue',jsonb_build_object(
      'version',1,'customer_id',v_customer.id,'to_email',v_patient_email,'template_type','reservation_created',
      'dedupe_key',v_dedupe,'resend_idempotency_key','idmp_'||encode(sha256(convert_to(v_dedupe,'UTF8')),'hex'),'payload',v_payload)));
  else
    insert into public.reservation_notifications(clinic_id,reservation_id,notification_type,channel,status,detail)
    values (p_clinic,v_reservation.id,'received','none','skipped','{"reason":"no_patient_channel"}');
  end if;
  if exists(select 1 from public.reservation_notifications where clinic_id=p_clinic and reservation_id=v_reservation.id and status='claimed') then
    raise exception 'Notification outbox not persisted';
  end if;
  select nullif(settings->>'email','') into v_clinic_email from public.clinic_settings where clinic_id=p_clinic and category='clinic_basic';
  if v_clinic_email is not null then
    v_dedupe := 'public-reservation-received:'||v_reservation.id||':'||v_ts;
    insert into public.email_outbox(clinic_id,reservation_id,customer_id,template_type,dedupe_key,resend_idempotency_key,to_email,payload,status)
    values (p_clinic,v_reservation.id,v_customer.id,'public-reservation-received',v_dedupe,
      'idmp_'||encode(sha256(convert_to(v_dedupe,'UTF8')),'hex'),v_clinic_email,
      v_payload||jsonb_build_object('channel',v_channel,'intakeSummary',p_booking->'intake_summary'),'pending');
  end if;
  return v_response;
end;
$$;
revoke all on function public.public_booking_candidates_v1(uuid,uuid,timestamptz[],text[]),
  public.get_public_booking_replay_v1(uuid,text,text,uuid),public.create_public_reservation_v1(uuid,text,text,jsonb)
  from public,anon,authenticated;
grant execute on function public.public_booking_candidates_v1(uuid,uuid,timestamptz[],text[]),
  public.get_public_booking_replay_v1(uuid,text,text,uuid),public.create_public_reservation_v1(uuid,text,text,jsonb)
  to service_role;
-- Preserve the existing event/recipient/reward claim. Quote validation and
-- snapshot belong to the same commit as that claim.
create function public.claim_priced_staff_availability_v1(
  p_clinic_id uuid, p_event_id uuid, p_customer_id uuid, p_line_user_id text,
  p_menu_id uuid, p_staff_id uuid, p_start_time timestamptz, p_end_time timestamptz,
  p_notes text, p_channel text, p_is_staff_requested boolean, p_intake_responses jsonb,
  p_campaign_id uuid, p_expected_price numeric
) returns table(id uuid,start_time timestamptz,end_time timestamptz,status text,updated_at timestamptz)
language plpgsql security invoker set search_path='' set lock_timeout='3s' as $$
declare
  fee numeric;
  total numeric;
  claimed uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('booking:'||p_clinic_id::text,0));
  select coalesce(r.nomination_fee,0),m.price+coalesce(r.nomination_fee,0) into fee,total
  from public.menus m join public.resources r on r.clinic_id=m.clinic_id
  where m.clinic_id=p_clinic_id and m.id=p_menu_id and r.id=p_staff_id and p_is_staff_requested
  for share of m,r;
  if not found or total is null or total not between 0 and 99999999.99
     or (p_expected_price is not null and p_expected_price<>total) then
    raise exception 'PRICE_CHANGED' using errcode='YS008';
  end if;
  -- The #188 claim inserts the master-derived snapshot before any downstream
  -- trigger observes the reservation. Hold both master rows stable for that claim.
  select c.id into strict claimed from public.create_staff_availability_reservation(
    p_clinic_id,p_event_id,p_customer_id,p_line_user_id,p_menu_id,p_staff_id,p_start_time,
    p_end_time,p_notes,p_channel,p_is_staff_requested,p_intake_responses,p_campaign_id) c;
  return query select r.id,r.start_time,r.end_time,r.status::text,r.updated_at
    from public.reservations r where r.id=claimed and r.clinic_id=p_clinic_id
      and r.is_staff_requested and r.staff_nomination_fee=fee and r.price=total and r.actual_price is null;
  if not found then
    raise exception 'CLAIM_SNAPSHOT_MISMATCH' using errcode='YS009';
  end if;
end;
$$;
revoke all on function public.claim_priced_staff_availability_v1(uuid,uuid,uuid,text,uuid,uuid,timestamptz,timestamptz,text,text,boolean,jsonb,uuid,numeric)
  from public,anon,authenticated;
grant execute on function public.claim_priced_staff_availability_v1(uuid,uuid,uuid,text,uuid,uuid,timestamptz,timestamptz,text,text,boolean,jsonb,uuid,numeric)
  to service_role;
commit;
