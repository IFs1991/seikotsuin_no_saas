# Replays the repository's migrations in a new network-isolated PG17 cluster.
# Run with PowerShell 7, Docker Desktop, Node.js and the pinned local images.
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$schema = Join-Path $repo 'supabase'
$name = 'booking-200-lab-' + [Guid]::NewGuid().ToString('N')
$started = @()

function Start-LabContainer([string]$ContainerName, [string[]]$Options) {
  docker run -d --pull never --name $ContainerName @Options | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Cannot start $ContainerName" }
}

function Wait-Lab([string[]]$Probe) {
  $until = [DateTime]::UtcNow.AddSeconds(90)
  do {
    docker exec $name @Probe *> $null
    if ($LASTEXITCODE -eq 0) { return }
    Start-Sleep -Milliseconds 500
  } while ([DateTime]::UtcNow -lt $until)
  throw "Lab service did not become ready in $name"
}

$catalog = @'
select jsonb_build_object(
  'receipt_rls', (select relrowsecurity from pg_class where oid=to_regclass('public.public_booking_requests')),
  'receipt_constraints', (select jsonb_agg(pg_get_constraintdef(oid) order by conname) from pg_constraint where conrelid=to_regclass('public.public_booking_requests')),
  'receipt_indexes', (select jsonb_agg(indexdef order by indexname) from pg_indexes where schemaname='public' and tablename='public_booking_requests'),
  'schedule_triggers', (select count(*) from pg_trigger where tgname in ('booking_schedule_lock_v1','booking_validate_interval_v1') and tgenabled='O'),
  'public_rpc', (select jsonb_agg(jsonb_build_object('name',oid::regprocedure::text,'service_role',has_function_privilege('service_role',oid,'execute'),'anon',has_function_privilege('anon',oid,'execute'),'authenticated',has_function_privilege('authenticated',oid,'execute')) order by proname) from pg_proc where pronamespace='public'::regnamespace and proname in ('create_public_reservation_v1','get_public_booking_replay_v1','claim_priced_staff_availability_v1','public_booking_candidates_v1'))
);
'@
$yoiCatalog = @'
select jsonb_build_object(
  'yoi_tables', (select jsonb_agg(jsonb_build_object('name',c.relname,'rls',c.relrowsecurity,'constraints',(select jsonb_agg(pg_get_constraintdef(oid) order by conname) from pg_constraint where conrelid=c.oid),'indexes',(select jsonb_agg(indexdef order by indexname) from pg_indexes where schemaname='public' and tablename=c.relname)) order by c.relname) from pg_class c where c.relnamespace='public'::regnamespace and c.relname in ('yoi_salon_listings','yoi_salon_listing_menus','yoi_salon_listing_consents','reservation_acquisition_attributions')),
  'yoi_rpc', (select jsonb_agg(jsonb_build_object('name',oid::regprocedure::text,'service_role',has_function_privilege('service_role',oid,'execute'),'anon',has_function_privilege('anon',oid,'execute'),'authenticated',has_function_privilege('authenticated',oid,'execute')) order by proname) from pg_proc where pronamespace='public'::regnamespace and proname in ('yoi_booking_catalog_v1','yoi_booking_access_v1','create_yoi_booking_v1','get_yoi_booking_replay_v1'))
);
'@
$feeCatalog = @'
select jsonb_build_object(
  'fee_tables', (select jsonb_agg(jsonb_build_object('name',c.relname,'rls',c.relrowsecurity,
    'select_service',has_table_privilege('service_role',c.oid,'select'),
    'write_service',has_table_privilege('service_role',c.oid,'insert,update,delete,truncate'),
    'indexes',(select jsonb_agg(indexname order by indexname) from pg_indexes where schemaname='public' and tablename=c.relname)) order by c.relname)
    from pg_class c where c.relnamespace='public'::regnamespace and c.relname in
    ('booking_confirmation_events','booking_fee_policies','booking_contract_evidence','booking_fee_evaluations')),
  'fee_rpc', (select jsonb_build_object('name',oid::regprocedure::text,'service_role',has_function_privilege('service_role',oid,'execute'),
    'anon',has_function_privilege('anon',oid,'execute'),'authenticated',has_function_privilege('authenticated',oid,'execute'))
    from pg_proc where pronamespace='public'::regnamespace and proname='evaluate_booking_fee_v1'),
  'fee_trigger', (select count(*) from pg_trigger where tgname='booking_first_confirmation_v1' and tgenabled='O')
);
'@
$legacyFixture = @'
select gen_random_uuid() as legacy_clinic, gen_random_uuid() as legacy_menu, gen_random_uuid() as legacy_staff,
       gen_random_uuid() as legacy_customer, gen_random_uuid() as legacy_reservation \gset
insert into public.clinics(id,name) values(:'legacy_clinic','Synthetic legacy clinic');
insert into public.menus(id,clinic_id,name,price,duration_minutes) values(:'legacy_menu',:'legacy_clinic','Synthetic legacy menu',5000,30);
insert into public.resources(id,clinic_id,type,name) values(:'legacy_staff',:'legacy_clinic','staff','Synthetic legacy resource');
insert into public.customers(id,clinic_id,name,phone) values(:'legacy_customer',:'legacy_clinic','Synthetic legacy customer','000');
insert into public.reservations(id,clinic_id,menu_id,staff_id,customer_id,start_time,end_time,status)
  values(:'legacy_reservation',:'legacy_clinic',:'legacy_menu',:'legacy_staff',:'legacy_customer',now()+interval '10 days',now()+interval '10 days 30 minutes','unconfirmed');
'@
$verifyLegacy = @'
update public.reservations set status='confirmed' where clinic_id=:'legacy_clinic' and id=:'legacy_reservation';
select ((select count(*) from public.reservations where id=:'legacy_reservation' and status='confirmed')=1
  and not exists(select 1 from public.booking_confirmation_events where reservation_id=:'legacy_reservation')
  and not exists(select 1 from app_private.booking_confirmation_cohort_v1 where reservation_id=:'legacy_reservation')) as legacy_excluded \gset
\if :legacy_excluded
\echo PASS #202 pre-migration reservation confirmed after migration without enrollment or fee event
\else
\echo FAIL #202 historical reservation enrolled
\quit 1
\endif
'@
try {
  Start-LabContainer $name @('--network','none','-e','POSTGRES_PASSWORD=isolated-fixture-only','-v',("${schema}:/os:ro"),'public.ecr.aws/supabase/postgres:17.6.1.165')
  $started += $name
  Wait-Lab @('pg_isready','-h','127.0.0.1','-U','postgres')
  $net = "container:$name"
  Start-LabContainer "$name-auth" @('--network',$net,'-e','GOTRUE_API_HOST=127.0.0.1','-e','GOTRUE_API_PORT=9999','-e','API_EXTERNAL_URL=http://127.0.0.1:9999','-e','GOTRUE_SITE_URL=http://127.0.0.1','-e','GOTRUE_DB_DRIVER=postgres','-e','GOTRUE_DB_DATABASE_URL=postgres://supabase_auth_admin:isolated-fixture-only@127.0.0.1:5432/postgres','-e','GOTRUE_JWT_SECRET=booking-200-isolated-synthetic-test-value','public.ecr.aws/supabase/gotrue:v2.195.0')
  $started += "$name-auth"
  Wait-Lab @('curl','-fsS','http://127.0.0.1:9999/health')

  $files = Get-ChildItem -LiteralPath (Join-Path $schema 'migrations') -Filter '*.sql' | Sort-Object Name
  $atomic = '20261207092313_public_booking_atomic_v1'
  $yoi = '20261207100007_yoi_booking_acquisition_v1'
  $fees = '20261207101425_booking_confirmation_fees_v1'
  $commands = @(
    'create schema if not exists supabase_migrations;',
    'create table if not exists supabase_migrations.schema_migrations(version text primary key,name text,statements text[]);'
  )
  foreach ($file in $files) {
    if ($file.BaseName -notmatch '^(\d{14})_([a-zA-Z0-9_-]+)$') { throw "Unexpected migration name $($file.Name)" }
    $version = $Matches[1]
    $title = $Matches[2]
    if ($file.BaseName -eq $atomic) { $commands += @('\echo CATALOG BEFORE #200', $catalog) }
    if ($file.BaseName -eq $yoi) { $commands += @('\echo CATALOG BEFORE #201', $yoiCatalog) }
    if ($file.BaseName -eq $fees) { $commands += @('\echo CATALOG BEFORE #202', $feeCatalog, $legacyFixture) }
    $commands += "\i /os/migrations/$($file.Name)"
    $commands += 'reset search_path; reset check_function_bodies;'
    $commands += "insert into supabase_migrations.schema_migrations(version,name) values ('$version','$title');"
    if ($file.BaseName -eq $atomic) { $commands += @('\echo CATALOG AFTER #200', $catalog) }
    if ($file.BaseName -eq $yoi) { $commands += @('\echo CATALOG AFTER #201', $yoiCatalog) }
    if ($file.BaseName -eq $fees) { $commands += @('\echo CATALOG AFTER #202', $feeCatalog, $verifyLegacy) }
  }
  $commands += 'create extension if not exists pgtap with schema extensions;'
  $commands += '\i /os/seed.sql'
  $schemaResult = @($commands | docker exec -i $name psql -XqtA -U postgres -v ON_ERROR_STOP=1)
  if ($LASTEXITCODE -ne 0) { throw 'Migration replay failed' }
  $schemaResult | Select-String '^(CATALOG (BEFORE|AFTER)|PASS #202|\{.*"(receipt_rls|yoi_tables|fee_tables)")' | ForEach-Object { $_.Line }
  if (-not ($schemaResult -match '^PASS #202 pre-migration')) { throw 'Missing historical booking check' }
  Write-Output "PASS migrations $($files.Count) and local seed"

  $cases = (Get-ChildItem -LiteralPath (Join-Path $schema 'tests') -Filter '*.sql' | Sort-Object Name).BaseName
  $testCount = 0
  foreach ($case in $cases) {
    $lines = @(docker exec $name psql -XAt -U postgres -v ON_ERROR_STOP=1 -f "/os/tests/$case.sql")
    $plan = @($lines -match '^1\.\.\d+$')
    $ok = @($lines -match '^ok \d+').Count
    if ($LASTEXITCODE -ne 0 -or $plan.Count -ne 1 -or $plan[0] -ne "1..$ok" -or $lines -match '^not ok|# (TODO|SKIP)') {
      $lines | Select-String '^not ok|^#'
      throw "FAIL $case"
    }
    Write-Output "PASS $case $ok"
    $testCount += $ok
  }
  Write-Output "PASS $($cases.Count) pgTAP suites, $testCount assertions"
  Start-LabContainer "$name-rest" @('--network',$net,'-e','PGRST_DB_SCHEMAS=public','-e','PGRST_DB_ANON_ROLE=anon','-e','PGRST_JWT_SECRET=booking-200-isolated-synthetic-test-value','-e','PGRST_DB_URI=postgres://authenticator:isolated-fixture-only@127.0.0.1:5432/postgres','public.ecr.aws/supabase/postgrest:v14.17')
  $started += "$name-rest"
  Wait-Lab @('curl','-fsS','http://127.0.0.1:3000/')
  node (Join-Path $PSScriptRoot 'verify-public-booking-races.mjs') $name --yoi --fees --recovery
  if ($LASTEXITCODE -ne 0) { throw 'PostgREST acceptance failed' }
} finally {
  [array]::Reverse($started)
  foreach ($owned in $started) { docker stop $owned | Out-Null }
  Write-Output "Stopped synthetic lab containers for $name"
}
