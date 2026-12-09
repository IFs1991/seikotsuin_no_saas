-- #201. See docs/stabilization/spec-yoi-booking-acquisition-v1.md
begin;
create table public.yoi_salon_listings (
  clinic_id uuid primary key references public.clinics(id),
  verified_owner_id uuid not null,
  owner_evidence_id uuid not null,
  verified_at timestamptz not null,
  booking_enabled boolean not null default false,
  published boolean not null default false,
  display_policy text not null check(display_policy in ('general_catalog','restricted_catalog'))
);
create table public.yoi_salon_listing_consents (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.yoi_salon_listings,
  owner_id uuid not null,
  purpose text not null check(purpose in ('listing','menu','priority')),
  menu_id uuid,
  terms_version text not null check(length(trim(terms_version))>0),
  evidence_id uuid not null,
  granted_at timestamptz not null,
  revoked_at timestamptz check(revoked_at>=granted_at),
  unique(id,clinic_id),
  unique(id,clinic_id,menu_id),
  foreign key(menu_id,clinic_id) references public.menus(id,clinic_id),
  check ((purpose='menu')=(menu_id is not null))
);
alter table public.yoi_salon_listing_consents add column public_label text;
alter table public.yoi_salon_listing_consents add constraint yoi_menu_label_required check(purpose='priority' or (public_label is not null and length(trim(public_label)) between 1 and 100));
create unique index yoi_active_store_consent on public.yoi_salon_listing_consents(clinic_id,purpose) where revoked_at is null and menu_id is null;
create unique index yoi_active_menu_consent on public.yoi_salon_listing_consents(clinic_id,menu_id) where revoked_at is null and purpose='menu';
create function app_private.keep_yoi_consent_evidence_v1() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if tg_op='DELETE' or old.revoked_at is not null or new.revoked_at is null or
  (to_jsonb(old)-'revoked_at') is distinct from (to_jsonb(new)-'revoked_at') then
  raise exception 'Insert a new consent; evidence is immutable';
 end if;
 return new;
end; $$;
revoke all on function app_private.keep_yoi_consent_evidence_v1() from public,anon,authenticated;
create trigger yoi_consent_evidence before update or delete on public.yoi_salon_listing_consents
for each row execute function app_private.keep_yoi_consent_evidence_v1();
create table public.yoi_salon_listing_menus (
  clinic_id uuid not null references public.yoi_salon_listings,
  menu_id uuid not null,
  consent_id uuid not null,
  published boolean not null default false,
  primary key (clinic_id,menu_id),
  foreign key (menu_id,clinic_id) references public.menus(id,clinic_id),
  foreign key (consent_id,clinic_id,menu_id) references public.yoi_salon_listing_consents(id,clinic_id,menu_id)
);
create table public.reservation_acquisition_attributions (
  reservation_id uuid primary key,
  clinic_id uuid not null,
  menu_id uuid not null,
  jti text not null unique check(length(jti) between 16 and 64),
  source text not null check(source in ('organic','priority')),
  surface text not null check(surface in ('chatgpt','claude','other_mcp','web')),
  listing_consent_id uuid not null,
  menu_consent_id uuid not null,
  priority_consent_id uuid,
  proposal_id uuid,
  proposal_version text,
  recorded_at timestamptz not null default now(),
  foreign key (reservation_id,clinic_id) references public.reservations(id,clinic_id),
  foreign key (listing_consent_id,clinic_id) references public.yoi_salon_listing_consents(id,clinic_id),
  foreign key (menu_consent_id,clinic_id,menu_id) references public.yoi_salon_listing_consents(id,clinic_id,menu_id),
  foreign key (priority_consent_id,clinic_id) references public.yoi_salon_listing_consents(id,clinic_id),
  check ((source='priority' and priority_consent_id is not null and proposal_id is not null and length(trim(proposal_version))>0 and proposal_version is not null)
    or (source='organic' and priority_consent_id is null and proposal_id is null and proposal_version is null))
);
create index yoi_consents_menu_clinic_idx on public.yoi_salon_listing_consents(menu_id,clinic_id)
  where menu_id is not null;
create index yoi_listing_menus_menu_clinic_idx on public.yoi_salon_listing_menus(menu_id,clinic_id);
create index yoi_listing_menus_consent_idx on public.yoi_salon_listing_menus(consent_id,clinic_id,menu_id);
create index acquisition_reservation_clinic_idx on public.reservation_acquisition_attributions(reservation_id,clinic_id);
create index acquisition_listing_consent_idx on public.reservation_acquisition_attributions(listing_consent_id,clinic_id);
create index acquisition_menu_consent_idx on public.reservation_acquisition_attributions(menu_consent_id,clinic_id,menu_id);
create index acquisition_priority_consent_idx on public.reservation_acquisition_attributions(priority_consent_id,clinic_id)
  where priority_consent_id is not null;
do $$
declare rel text;
begin
  foreach rel in array array['yoi_salon_listings','yoi_salon_listing_menus','yoi_salon_listing_consents','reservation_acquisition_attributions'] loop
    execute format('alter table public.%I enable row level security',rel);
    execute format('revoke all on table public.%I from public,anon,authenticated,service_role',rel);
    execute format('grant select on public.%I to service_role',rel);
    if rel<>'reservation_acquisition_attributions' then
      execute format('create trigger booking_schedule_lock_v1 before insert or update or delete on public.%I for each row execute function app_private.serialize_booking_schedule_v1()',rel);
    end if;
  end loop;
end; $$;
grant insert on public.reservation_acquisition_attributions to service_role;
-- Keep ownership and consent checks identical for catalog, replay and attribution.
-- A later price change affects new quotes, not an already committed receipt.
create view app_private.yoi_consented_menus_v1 with (security_invoker=true) as
  select c.id as clinic_id,lc.public_label as clinic_name,m.id as menu_id,mc.public_label as menu_name,
    m.duration_minutes,m.price,l.display_policy,l.verified_owner_id,
    lc.id as listing_consent_id,mc.id as menu_consent_id
  from public.yoi_salon_listings l join public.clinics c on c.id=l.clinic_id and c.is_active
  join public.yoi_salon_listing_menus a using(clinic_id)
  join public.menus m on m.id=a.menu_id and m.clinic_id=l.clinic_id
  join public.yoi_salon_listing_consents mc on mc.id=a.consent_id and mc.clinic_id=l.clinic_id
  join public.yoi_salon_listing_consents lc on lc.clinic_id=l.clinic_id
      and lc.purpose='listing' and lc.owner_id=l.verified_owner_id and lc.granted_at<=now() and lc.revoked_at is null
  join public.clinic_settings cfg on cfg.clinic_id=l.clinic_id and cfg.category='booking_calendar'
  where l.published and l.booking_enabled
    and l.verified_at<=now() and a.published and m.is_public and m.is_active and m.is_deleted=false
    and cfg.settings->'allowOnlineBooking'='true'::jsonb
    and mc.purpose='menu' and mc.owner_id=l.verified_owner_id and mc.granted_at<=now() and mc.revoked_at is null
    and lc.public_label is not null;
revoke all on app_private.yoi_consented_menus_v1 from public,anon,authenticated,service_role;
grant select on app_private.yoi_consented_menus_v1 to service_role;

create function public.yoi_booking_catalog_v1(p_clinic uuid,p_menu uuid default null)
returns table(clinic_id uuid,clinic_name text,menu_id uuid,menu_name text,duration_minutes integer,price numeric,display_policy text)
language sql stable security invoker set search_path='' as $$
  select c.clinic_id,c.clinic_name,c.menu_id,c.menu_name,c.duration_minutes,
    case when c.display_policy='general_catalog' then c.price end,c.display_policy
  from app_private.yoi_consented_menus_v1 c
  where c.clinic_id=p_clinic and (p_menu is null or c.menu_id=p_menu)
    and c.price between 0 and 99999999.99;
$$;
create function public.yoi_booking_access_v1(p_clinic uuid,p_menu uuid,p_claims jsonb)
returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from app_private.yoi_consented_menus_v1 c
   where c.clinic_id=p_clinic and c.menu_id=p_menu
   and p_clinic=(p_claims->>'cid')::uuid and p_menu=(p_claims->>'mid')::uuid and c.display_policy=p_claims->>'dp'
   and (p_claims->>'exp')::bigint>extract(epoch from clock_timestamp())
   and (p_claims->>'source'='organic' or (p_claims->>'source'='priority' and exists(
     select 1 from public.yoi_salon_listing_consents pc where pc.clinic_id=p_clinic and pc.purpose='priority'
       and pc.owner_id=c.verified_owner_id and pc.id=(p_claims->>'agreement_id')::uuid
       and pc.revoked_at is null and pc.granted_at<=now()))));
$$;
create function public.get_yoi_booking_replay_v1(p_clinic uuid,p_key text,p_digest text,p_claims jsonb,p_generation uuid default null)
returns jsonb language plpgsql security invoker set search_path='' set lock_timeout='3s' as $$
declare result jsonb; label text; store_label text;
begin
 perform pg_advisory_xact_lock(hashtextextended('booking:'||p_clinic::text,0));
 if not public.yoi_booking_access_v1(p_clinic,(p_claims->>'mid')::uuid,p_claims) then raise exception 'HANDOFF_UNAVAILABLE' using errcode='YS010'; end if;
 result:=public.get_public_booking_replay_v1(p_clinic,p_key,p_digest,p_generation);
 if result is null then return null; end if;
 select consent.public_label,lc.public_label into label,store_label from public.reservation_acquisition_attributions a join public.yoi_salon_listing_consents consent
 on consent.id=a.menu_consent_id and consent.clinic_id=a.clinic_id join public.yoi_salon_listing_consents lc on lc.id=a.listing_consent_id and lc.clinic_id=a.clinic_id where a.clinic_id=p_clinic and a.reservation_id=(result->>'reservation_id')::uuid and a.jti=p_claims->>'jti' and consent.revoked_at is null and lc.revoked_at is null;
 if not found then raise exception 'HANDOFF_CONFLICT' using errcode='YS002'; end if;
 return result||jsonb_build_object('menu_name',label,'clinic_name',store_label);
end; $$;
revoke all on function public.get_yoi_booking_replay_v1(uuid,text,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.get_yoi_booking_replay_v1(uuid,text,text,jsonb,uuid) to service_role;
create function public.create_yoi_booking_v1(p_clinic uuid,p_key text,p_digest text,p_booking jsonb,p_claims jsonb)
returns jsonb language plpgsql security invoker set search_path='' set lock_timeout='3s' as $$
declare result jsonb; menu uuid := (p_booking->>'menu_id')::uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('booking:'||p_clinic::text,0));
  if exists(select 1 from public.reservation_acquisition_attributions where jti=p_claims->>'jti') then
    result:=public.get_yoi_booking_replay_v1(p_clinic,p_key,p_digest,p_claims,(p_booking->>'generation')::uuid);
    if result is null then raise exception 'HANDOFF_CONFLICT' using errcode='YS002'; end if;
    return result;
  end if;
  if not public.yoi_booking_access_v1(p_clinic,menu,p_claims)
    or (p_claims->>'st')::timestamptz is distinct from (p_booking->>'start_time')::timestamptz
    or coalesce(p_booking->>'staff_id','any') is distinct from p_claims->>'sid'
    or (p_booking->>'end_time')::timestamptz-(p_booking->>'start_time')::timestamptz is distinct from make_interval(mins=>(p_claims->>'qd')::int)
    then raise exception 'HANDOFF_UNAVAILABLE' using errcode='YS010'; end if;
  if p_claims->>'dp'='general_catalog' and (p_claims->>'qp')::numeric is distinct from (p_booking->>'expected_price')::numeric then
    raise exception 'PRICE_CHANGED' using errcode='YS008'; end if;
  if p_claims->>'dp'='general_catalog' and (p_claims->>'qn')::numeric is distinct from
     coalesce((select nomination_fee from public.resources where clinic_id=p_clinic and id=(p_booking->>'staff_id')::uuid),0) then
    raise exception 'PRICE_CHANGED' using errcode='YS008'; end if;
  result:=public.create_public_reservation_v1(p_clinic,p_key,p_digest,p_booking);
  insert into public.reservation_acquisition_attributions(reservation_id,clinic_id,menu_id,jti,source,surface,listing_consent_id,
    menu_consent_id,priority_consent_id,proposal_id,proposal_version)
  select (result->>'reservation_id')::uuid,p_clinic,menu,p_claims->>'jti',p_claims->>'source',p_claims->>'srf',
    c.listing_consent_id,c.menu_consent_id,(p_claims->>'agreement_id')::uuid,(p_claims->>'proposal_id')::uuid,p_claims->>'proposal_version'
  from app_private.yoi_consented_menus_v1 c where c.clinic_id=p_clinic and c.menu_id=menu;
  if not found then raise exception 'HANDOFF_UNAVAILABLE' using errcode='YS010'; end if;
  return public.get_yoi_booking_replay_v1(p_clinic,p_key,p_digest,p_claims,(p_booking->>'generation')::uuid);
end; $$;
revoke all on function public.yoi_booking_catalog_v1(uuid,uuid),public.yoi_booking_access_v1(uuid,uuid,jsonb),
 public.create_yoi_booking_v1(uuid,text,text,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.yoi_booking_catalog_v1(uuid,uuid),public.yoi_booking_access_v1(uuid,uuid,jsonb),
 public.create_yoi_booking_v1(uuid,text,text,jsonb,jsonb) to service_role;
commit;
