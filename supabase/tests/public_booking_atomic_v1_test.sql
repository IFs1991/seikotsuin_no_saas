begin;
set local search_path = extensions, public, pg_catalog;
select plan(12);
select has_table('public', 'public_booking_requests', 'receipt table exists');
select has_function('public', 'create_public_reservation_v1', array['uuid','text','text','jsonb'], 'atomic booking exists');
select has_function('public', 'get_public_booking_replay_v1', array['uuid','text','text','uuid'], 'scoped replay exists');
select ok(not has_function_privilege('anon', 'public.create_public_reservation_v1(uuid,text,text,jsonb)', 'execute'), 'anon cannot create');
select ok(not has_function_privilege('authenticated', 'public.create_public_reservation_v1(uuid,text,text,jsonb)', 'execute'), 'authenticated cannot create directly');
select ok(has_function_privilege('service_role', 'public.create_public_reservation_v1(uuid,text,text,jsonb)', 'execute'), 'server can create');
select ok(not has_function_privilege('anon', 'public.get_public_booking_replay_v1(uuid,text,text,uuid)', 'execute'), 'anon cannot replay');
select ok(not has_function_privilege('authenticated', 'public.get_public_booking_replay_v1(uuid,text,text,uuid)', 'execute'), 'authenticated cannot replay directly');
select ok(not has_table_privilege('authenticated', 'public.public_booking_requests', 'select'), 'receipts are server-only');
select ok(not has_table_privilege('anon', 'public.public_booking_requests', 'insert'), 'anon cannot mint receipts');
select ok((select relrowsecurity from pg_class where oid = 'public.public_booking_requests'::regclass), 'receipt RLS enabled');
select ok(
  has_function_privilege('service_role', 'app_private.public_booking_options_v1(jsonb,text[])', 'execute')
  and not has_function_privilege('anon', 'app_private.public_booking_options_v1(jsonb,text[])', 'execute')
  and not has_function_privilege('authenticated', 'app_private.public_booking_options_v1(jsonb,text[])', 'execute')
  and not has_function_privilege('supabase_auth_admin', 'app_private.public_booking_options_v1(jsonb,text[])', 'execute'),
  'only the booking service role can execute the private option resolver among runtime roles'
);
select * from finish();
rollback;
