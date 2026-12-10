// Only the local acceptance container is supported. All fixtures are synthetic.
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createHash, createHmac, randomUUID } from 'node:crypto';

const container = process.argv[2] ?? 'booking-200-acceptance';
const newLab = /^booking-200-lab-[0-9a-f]{32}$/.test(container);
assert.ok(
  newLab || ['booking-200-acceptance', 'booking-200-final'].includes(container)
);
const network = execFileSync(
  'docker',
  ['inspect', '--format', '{{.HostConfig.NetworkMode}}', container],
  { encoding: 'utf8' }
).trim();
assert.equal(network, 'none');
const clinic = randomUUID(),
  menu = randomUUID(),
  staff = randomUUID(),
  second = randomUUID();
const nextMonday = new Date();
nextMonday.setUTCDate(
  nextMonday.getUTCDate() + 8 - (nextMonday.getUTCDay() || 7)
);
nextMonday.setUTCHours(1, 0, 0, 0);
const at = minutes =>
  new Date(nextMonday.getTime() + minutes * 60000).toISOString();
const hours = {
  hoursByDay: {
    monday: { isOpen: true, timeSlots: [{ start: '09:00', end: '18:00' }] },
  },
};
const calendar = { allowOnlineBooking: true };
const hash = value => createHash('sha256').update(value).digest('hex');

function run(args, stdin) {
  return new Promise((resolve, reject) => {
    const child = spawn('docker', ['exec', '-i', container, ...args], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '',
      stderr = '';
    child.stdout.on('data', data => (stdout += data));
    child.stderr.on('data', data => (stderr += data));
    child.on('error', reject);
    child.on('close', code =>
      code === 0 ? resolve(stdout.trim()) : reject(new Error(stderr))
    );
    child.stdin.end(stdin);
  });
}
const sql = statement =>
  run(['psql', '-XqAt', '-U', 'postgres', '-v', 'ON_ERROR_STOP=1'], statement);
function jwt(role) {
  const encode = value =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const signed =
    encode({ alg: 'HS256', typ: 'JWT' }) +
    '.' +
    encode({ role, exp: Math.floor(Date.now() / 1000) + 600 });
  return (
    signed +
    '.' +
    createHmac('sha256', 'booking-200-isolated-synthetic-test-value')
      .update(signed)
      .digest('base64url')
  );
}
async function post(name, args, role = 'service_role') {
  const raw = await run(
    [
      'curl',
      '--silent',
      '--show-error',
      '--write-out',
      '\n%{http_code}',
      '-H',
      'Content-Type: application/json',
      '-H',
      'Authorization: Bearer ' + jwt(role),
      '--data-binary',
      '@-',
      'http://127.0.0.1:3000/rpc/' + name,
    ],
    JSON.stringify(args)
  );
  const split = raw.lastIndexOf('\n');
  return {
    status: Number(raw.slice(split + 1)),
    data: JSON.parse(raw.slice(0, split) || 'null'),
  };
}
function args(minute, key, chosen = staff) {
  return {
    p_clinic: clinic,
    p_key: hash(key),
    p_digest: hash(key + 'payload'),
    p_booking: {
      menu_id: menu,
      staff_id: chosen,
      start_time: at(minute),
      end_time: at(minute + 30),
      expected_price: 5000,
      name: 'Synthetic',
      email: 'booking@example.invalid',
      hours,
      calendar,
      form: null,
      intake: [],
    },
  };
}
const create = (minute, key, chosen) =>
  post('create_public_reservation_v1', args(minute, key, chosen));
const counts = () =>
  sql(
    "select (select count(*) from public.reservations where clinic_id='" +
      clinic +
      "'),(select count(*) from public.customers where clinic_id='" +
      clinic +
      "'),(select count(*) from public.email_outbox where clinic_id='" +
      clinic +
      "')"
  );
await sql(`insert into public.clinics(id,name,is_active) values ('${clinic}','Synthetic race',true);
insert into public.clinic_settings(clinic_id,category,settings) values ('${clinic}','clinic_hours','${JSON.stringify(hours)}'),('${clinic}','booking_calendar','${JSON.stringify(calendar)}');
insert into public.menus(id,clinic_id,name,price,duration_minutes,is_public,is_deleted,buffer_after_minutes) values ('${menu}','${clinic}','Synthetic',5000,30,true,false,10);
insert into public.resources(id,clinic_id,name,type,supported_menus) select id,'${clinic}','Synthetic','staff',array['${menu}']::uuid[] from unnest(array['${staff}','${second}']::uuid[]) id;
insert into public.staff_shifts(clinic_id,staff_id,start_time,end_time,status) select '${clinic}',id,'${at(-60)}','${at(420)}','confirmed' from unnest(array['${staff}','${second}']::uuid[]) id;`);
for (const role of ['anon', 'authenticated']) {
  assert.ok(
    [401, 403, 404].includes(
      (await post('create_public_reservation_v1', args(0, 'deny'), role)).status
    )
  );
}
const same = await Promise.all(
  Array.from({ length: 6 }, () => create(0, 'same'))
);
assert.ok(
  same.every(x => x.status === 200),
  JSON.stringify(same)
);
assert.equal(new Set(same.map(x => x.data.reservation_id)).size, 1);
assert.equal(await counts(), '1|1|1');
const conflicting = await Promise.all(
  Array.from({ length: 6 }, (_, i) => create(60, 'race' + i))
);
assert.equal(conflicting.filter(x => x.status === 200).length, 1);
assert.ok(
  conflicting.filter(x => x.status !== 200).every(x => x.data.code === 'YS001')
);
const autos = await Promise.all(
  Array.from({ length: 4 }, (_, i) => create(120, 'auto' + i, null))
);
assert.equal(
  new Set(autos.filter(x => x.status === 200).map(x => x.data.resource_id))
    .size,
  2
);
assert.equal(await counts(), '4|4|4');
const internalInsert = `insert into public.reservations(clinic_id,menu_id,staff_id,customer_id,start_time,end_time,status,is_deleted)
select '${clinic}','${menu}','${staff}',id,'${at(30)}','${at(60)}','confirmed',null from public.customers where clinic_id='${clinic}' limit 1;`;
await assert.rejects(sql(internalInsert), /SLOT_UNAVAILABLE/);
async function scheduleRace(statement, minute, label) {
  const tag = 'booking-test-' + randomUUID();
  const writer = sql(
    `begin; set local application_name='${tag}'; ${statement}; select pg_sleep(2); commit;`
  );
  try {
    const deadline = Date.now() + 5000;
    while (
      (await sql(
        `select count(*) from pg_stat_activity where application_name='${tag}' and wait_event='PgSleep'`
      )) !== '1'
    ) {
      if (Date.now() > deadline)
        throw new Error('Could not synchronize ' + label);
    }
    assert.equal((await create(minute, label)).data.code, 'YS001');
  } finally {
    await writer;
  }
}
await scheduleRace(
  `insert into public.blocks(clinic_id,resource_id,start_time,end_time,reason) values ('${clinic}','${staff}','${at(180)}','${at(210)}','Synthetic')`,
  180,
  'blocked'
);
await scheduleRace(
  `update public.staff_shifts set status='cancelled' where clinic_id='${clinic}' and staff_id='${staff}'`,
  240,
  'off_shift'
);
assert.equal(await counts(), '4|4|4');
// A later schedule edit may withdraw future availability. It must preserve
// accepted appointments and may never re-open the same occupied interval.
const retained = same[0].data.reservation_id;
await sql(
  `insert into public.blocks(clinic_id,resource_id,start_time,end_time,reason) values ('${clinic}','${staff}','${at(0)}','${at(30)}','Synthetic schedule revision')`
);
assert.equal(
  await sql(
    `select (is_deleted is not true and status='unconfirmed') from public.reservations where id='${retained}' and clinic_id='${clinic}'`
  ),
  't'
);
assert.equal((await create(0, 'after-schedule-change')).data.code, 'YS001');
assert.equal((await create(0, 'same')).data.reservation_id, retained);
console.log(
  'PASS PG17/PostgREST role denial, parallel replay, occupied slot, auto assignment, buffer, blocks, shift and atomic counts'
);

const protectedTables = [
  'public_booking_requests',
  'reservations',
  'customers',
  'reservation_notifications',
  'email_outbox',
];
const snapshot = tables =>
  sql(
    'select ' +
      tables
        .map(
          table =>
            `(select md5(string_agg(row_value, ',' order by row_value)) from (select to_jsonb(t)::text as row_value from public.${table} t where clinic_id='${clinic}') rows)`
        )
        .join(',')
  );
async function rollback(file) {
  assert.ok(newLab, 'Recovery requires a new isolated lab');
  await run(
    [
      'psql',
      '-Xq',
      '-U',
      'postgres',
      '-v',
      'ON_ERROR_STOP=1',
      '-f',
      '/os/rollbacks/' + file + '.sql',
    ],
    ''
  );
}
async function checkGrants(signatures, expected) {
  for (const signature of signatures) {
    assert.equal(
      await sql(
        `select has_function_privilege('service_role','${signature}','execute')`
      ),
      expected
    );
  }
}
async function restoreGrants(signatures) {
  await sql(
    'grant execute on function ' + signatures.join(',') + ' to service_role;'
  );
  await checkGrants(signatures, 't');
}
let priorityReservation;
if (process.argv.includes('--yoi')) {
  const owner = randomUUID(),
    consent = randomUUID(),
    jti = randomUUID();
  await sql(`insert into public.yoi_salon_listings values ('${clinic}','${owner}',gen_random_uuid(),now(),true,true,'restricted_catalog');
    insert into public.yoi_salon_listing_consents(id,clinic_id,owner_id,purpose,menu_id,terms_version,evidence_id,granted_at,public_label)
    values (gen_random_uuid(),'${clinic}','${owner}','listing',null,'1',gen_random_uuid(),now(),'Approved clinic'),
    ('${consent}','${clinic}','${owner}','menu','${menu}','1',gen_random_uuid(),now(),'Approved menu');
    insert into public.yoi_salon_listing_menus values ('${clinic}','${menu}','${consent}',true);`);
  const handoff = {
    cid: clinic,
    mid: menu,
    sid: second,
    st: at(300),
    qd: 30,
    dp: 'restricted_catalog',
    qp: null,
    qn: null,
    jti,
    exp: Math.floor(Date.now() / 1000) + 900,
    source: 'organic',
    srf: 'web',
  };
  const request = { ...args(300, 'yoi-browser', second), p_claims: handoff };
  for (const role of ['anon', 'authenticated']) {
    assert.ok(
      [401, 403, 404].includes(
        (await post('create_yoi_booking_v1', request, role)).status
      )
    );
  }
  const responses = await Promise.all(
    Array.from({ length: 5 }, () => post('create_yoi_booking_v1', request))
  );
  assert.ok(
    responses.every(
      r =>
        r.status === 200 &&
        r.data.menu_name === 'Approved menu' &&
        r.data.clinic_name === 'Approved clinic'
    ),
    JSON.stringify(responses)
  );
  assert.equal(new Set(responses.map(r => r.data.reservation_id)).size, 1);
  assert.equal(
    (
      await post('create_yoi_booking_v1', {
        ...request,
        p_key: hash('other-browser'),
      })
    ).data.code,
    'YS002'
  );
  assert.equal(await counts(), '5|5|5');
  assert.equal(
    await sql(
      `select count(*) from public.reservation_acquisition_attributions where clinic_id='${clinic}'`
    ),
    '1'
  );

  if (process.argv.includes('--recovery')) {
    const signatures = [
      'public.yoi_booking_catalog_v1(uuid,uuid)',
      'public.yoi_booking_access_v1(uuid,uuid,jsonb)',
      'public.create_yoi_booking_v1(uuid,text,text,jsonb,jsonb)',
      'public.get_yoi_booking_replay_v1(uuid,text,text,jsonb,uuid)',
    ];
    const tables = [
      ...protectedTables,
      'yoi_salon_listings',
      'yoi_salon_listing_menus',
      'yoi_salon_listing_consents',
      'reservation_acquisition_attributions',
    ];
    const before = await snapshot(tables);
    await rollback('20261207100007_yoi_booking_acquisition_v1');
    await checkGrants(signatures, 'f');
    const stopped = await post('create_yoi_booking_v1', request);
    assert.ok([401, 403, 404].includes(stopped.status));
    const ordinaryReplay = await create(0, 'same');
    assert.equal(ordinaryReplay.data.reservation_id, retained);
    assert.equal(await snapshot(tables), before);
    await restoreGrants(signatures);
    const restored = await post('create_yoi_booking_v1', request);
    assert.equal(restored.status, 200);
    assert.equal(
      restored.data.reservation_id,
      responses[0].data.reservation_id
    );
    assert.equal(await snapshot(tables), before);
    console.log(
      'PASS #201 rollback: four Yoi RPC grants revoked/restored, OS replay and nine table snapshots preserved'
    );
  }
  if (process.argv.includes('--fees')) {
    const agreement = randomUUID();
    const proposal = randomUUID();
    await sql(`insert into public.yoi_salon_listing_consents(id,clinic_id,owner_id,purpose,terms_version,evidence_id,granted_at)
      values ('${agreement}','${clinic}','${owner}','priority','1',gen_random_uuid(),now())`);
    const priority = await post('create_yoi_booking_v1', {
      ...args(360, 'priority-browser', second),
      p_claims: {
        ...handoff,
        jti: randomUUID(),
        st: at(360),
        source: 'priority',
        agreement_id: agreement,
        proposal_id: proposal,
        proposal_version: 'fixture-v1',
      },
    });
    assert.equal(priority.status, 200, JSON.stringify(priority));
    priorityReservation = priority.data.reservation_id;
    assert.equal(
      await sql(`select count(*) from public.reservation_acquisition_attributions
      where reservation_id='${priorityReservation}' and clinic_id='${clinic}' and source='priority'
      and proposal_id='${proposal}' and priority_consent_id='${agreement}'`),
      '1'
    );
  }
  await sql(
    `update public.yoi_salon_listings set published=false where clinic_id='${clinic}'`
  );
  assert.equal(
    (await post('create_yoi_booking_v1', request)).data.code,
    'YS010'
  );
  console.log(
    'PASS PostgREST concurrent handoff, separate browser, consent labels and suspension'
  );
}

if (process.argv.includes('--recovery')) {
  const writers = [
    'public.create_public_reservation_v1(uuid,text,text,jsonb)',
    'public.claim_priced_staff_availability_v1(uuid,uuid,uuid,text,uuid,uuid,timestamptz,timestamptz,text,text,boolean,jsonb,uuid,numeric)',
  ];
  const before = await snapshot(protectedTables);
  await rollback('20261207092313_public_booking_atomic_v1');
  await checkGrants(writers, 'f');
  const replay = await post('get_public_booking_replay_v1', {
    p_clinic: clinic,
    p_key: hash('same'),
    p_digest: hash('samepayload'),
  });
  assert.equal(replay.status, 200);
  assert.equal(replay.data.reservation_id, retained);
  assert.ok([401, 403, 404].includes((await create(0, 'same')).status));
  assert.equal(await snapshot(protectedTables), before);
  await restoreGrants(writers);
  assert.equal((await create(0, 'same')).data.reservation_id, retained);
  assert.equal(await snapshot(protectedTables), before);
  console.log(
    'PASS #200 rollback: two writer permissions revoked/restored, authorized replay and five table snapshots preserved'
  );
}

if (process.argv.includes('--fees')) {
  assert.equal(
    await sql(
      `select count(*) from public.booking_confirmation_events where clinic_id='${clinic}'`
    ),
    '0'
  );
  await sql(
    `update public.reservations set status='confirmed' where clinic_id='${clinic}' and id='${retained}'`
  );
  const eventId = await sql(
    `select event_id from public.booking_confirmation_events where clinic_id='${clinic}' and reservation_id='${retained}'`
  );
  const evaluation = {
    p_clinic: clinic,
    p_reservation: retained,
    p_request: eventId,
    p_policy: 'pilot-undecided-v1',
  };
  const effects = () =>
    sql(`select
    (select count(*) from public.stripe_webhook_events),
    (select count(*) from public.subscriptions),
    (select count(*) from public.billing_audit_logs),
    (select count(*) from public.email_outbox),
    (select count(*) from public.line_message_outbox),
    (select count(*) from public.reservation_notifications)`);
  const beforeEvaluation = await effects();
  for (const role of ['anon', 'authenticated'])
    assert.ok(
      [401, 403, 404].includes(
        (await post('evaluate_booking_fee_v1', evaluation, role)).status
      )
    );
  const requests = await Promise.all(
    Array.from({ length: 8 }, () => post('evaluate_booking_fee_v1', evaluation))
  );
  assert.ok(
    requests.every(r => r.status === 200),
    JSON.stringify(requests)
  );
  assert.equal(new Set(requests.map(r => r.data)).size, 1);
  assert.equal(
    await sql(
      `select count(*) from public.booking_fee_evaluations where clinic_id='${clinic}' and dry_run and outcome='excluded'`
    ),
    '1'
  );
  console.log(
    'PASS PostgREST initial confirmation, authorization and concurrent dry-run evaluation'
  );
  assert.equal(await effects(), beforeEvaluation);
  if (priorityReservation && process.argv.includes('--recovery')) {
    const backlog = () =>
      sql(`select count(*), count(*) filter (where initial.id is null)
      from public.booking_confirmation_events e left join public.booking_fee_evaluations initial
      on initial.clinic_id=e.clinic_id and initial.reservation_id=e.reservation_id and initial.supersedes_id is null
      where e.clinic_id='${clinic}'`);
    assert.equal(await backlog(), '1|0');
    const evaluator = [
      'public.evaluate_booking_fee_v1(uuid,uuid,uuid,text,uuid,uuid,uuid,text)',
    ];
    const tables = [
      ...protectedTables,
      'yoi_salon_listings',
      'yoi_salon_listing_menus',
      'yoi_salon_listing_consents',
      'reservation_acquisition_attributions',
      'booking_confirmation_events',
      'booking_contract_evidence',
      'booking_fee_evaluations',
    ];
    await sql(`insert into public.booking_contract_evidence
      (id,clinic_id,authority,authority_location,revision,decision,contract_status,rule_version,valid_from,valid_until,observed_at)
      values (gen_random_uuid(),'${clinic}','works','synthetic-location',1,'unknown','active','fixture-v1',now(),now()+interval '1 day',now())`);
    const retainedFeeData = () =>
      Promise.all([
        snapshot(tables),
        sql(
          `select jsonb_agg(to_jsonb(p) order by p.version) from public.booking_fee_policies p`
        ),
        sql(
          `select jsonb_agg(to_jsonb(c) order by c.reservation_id) from app_private.booking_confirmation_cohort_v1 c where c.clinic_id='${clinic}'`
        ),
      ]);
    const beforeRollback = await retainedFeeData();
    await rollback('20261207101425_booking_confirmation_fees_v1');
    await checkGrants(evaluator, 'f');
    assert.deepEqual(await retainedFeeData(), beforeRollback);
    await sql(
      `update public.reservations set status='confirmed' where clinic_id='${clinic}' and id='${priorityReservation}'`
    );
    const firstEvent =
      await sql(`select event_id from public.booking_confirmation_events
       where clinic_id='${clinic}' and reservation_id='${priorityReservation}'`);
    const priorityEvaluation = {
      ...evaluation,
      p_reservation: priorityReservation,
      p_request: firstEvent,
    };
    const preserved = await retainedFeeData();
    const beforeRetry = await effects();
    assert.ok(
      [401, 403, 404].includes(
        (await post('evaluate_booking_fee_v1', priorityEvaluation)).status
      )
    );
    assert.equal(await backlog(), '2|1');
    await restoreGrants(evaluator);
    assert.deepEqual(await retainedFeeData(), preserved);
    const retried = await post('evaluate_booking_fee_v1', priorityEvaluation);
    const replay = await post('evaluate_booking_fee_v1', priorityEvaluation);
    assert.equal(retried.status, 200);
    assert.equal(replay.status, 200);
    assert.equal(replay.data, retried.data);
    assert.equal(
      await sql(`select count(*) from public.booking_fee_evaluations f
      join public.booking_confirmation_events e using (reservation_id,clinic_id)
      join public.reservation_acquisition_attributions a using (reservation_id,clinic_id)
      where f.reservation_id='${priorityReservation}' and f.clinic_id='${clinic}'
        and f.request_id=e.event_id and a.source='priority'
        and f.outcome='hold' and f.reason='policy_undecided' and f.evaluated_yen is null and f.dry_run`),
      '1'
    );
    assert.equal(await effects(), beforeRetry);
    assert.equal(await backlog(), '2|0');
    console.log(
      'PASS #202 rollback: evaluator grant revoked/restored, 14 table snapshots preserved; #201 priority booking confirmed during outage, one event and one held evaluation after replay'
    );
    console.log(
      'PASS #202 recovery: clinic (confirmed events, pending evaluations) moved (1,0) -> (2,1) -> (2,0)'
    );
    console.log(
      'PASS #202 dry-run: Stripe events, subscriptions, billing audit, email/LINE outboxes and reservation notifications unchanged across evaluation and retry'
    );
  }
}
