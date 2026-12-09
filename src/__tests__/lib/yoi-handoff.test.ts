import { generateKeyPairSync, sign } from 'node:crypto';
import {
  verifyYoiHandoff,
  yoiAccessArguments,
} from '@/lib/services/yoi-handoff';
import type { Database } from '@/types/supabase';
const { createClient } = jest.requireActual<
  typeof import('@supabase/supabase-js')
>('@supabase/supabase-js');
const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const keys = {
  fixture: publicKey.export({ format: 'pem', type: 'spki' }).toString(),
};
const clinic = 'd2000000-0000-4000-8000-000000000001',
  menu = 'd2000000-0000-4000-8000-000000000002';
const claims = {
  iss: 'yoi-salon-mcp',
  aud: 'tiramisu-os-public-booking',
  v: 1,
  jti: 'synthetic-operation-123',
  iat: 1000,
  exp: 1900,
  cid: clinic,
  mid: menu,
  sid: 'any',
  st: '2026-12-14T01:00:00Z',
  qd: 30,
  dp: 'general_catalog',
  qp: 5000,
  qn: 0,
  srf: 'web',
  source: 'organic',
};
function signed(body: unknown) {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString('base64url');
  const input = encode({ alg: 'EdDSA', kid: 'fixture' }) + '.' + encode(body);
  return (
    input +
    '.' +
    sign(null, Buffer.from(input), privateKey).toString('base64url')
  );
}
describe('signed public handoff', () => {
  it('sends the verified claims as JSON in a PostgREST GET request', async () => {
    const verified = verifyYoiHandoff(signed(claims), keys, 1100);
    if (!verified) throw new Error('Expected a verified test handoff');
    const requests: Request[] = [];
    const client = createClient<Database>(
      'https://example.test',
      'synthetic-key',
      {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
          fetch: async (input, init) => {
            requests.push(new Request(input, init));
            return new Response('true', {
              headers: { 'Content-Type': 'application/json' },
            });
          },
        },
      }
    );
    const grant = await client.rpc(
      'yoi_booking_access_v1',
      yoiAccessArguments(verified),
      { get: true }
    );
    expect(grant.data).toBe(true);
    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe('GET');
    const query = new URL(requests[0].url).searchParams;
    expect(query.get('p_clinic')).toBe(clinic);
    expect(query.get('p_menu')).toBe(menu);
    expect(query.get('p_claims')).toBe(JSON.stringify(verified));
  });
  it('accepts hundredths of a yen within the reservation column range', () => {
    expect(
      verifyYoiHandoff(signed({ ...claims, qp: 0.3, qn: 0.2 }), keys, 1100)?.qp
    ).toBe(0.3);
    for (const invalid of [-0.01, 0.001, 100000000]) {
      expect(
        verifyYoiHandoff(signed({ ...claims, qp: invalid }), keys, 1100)
      ).toBeNull();
      expect(
        verifyYoiHandoff(signed({ ...claims, qn: invalid }), keys, 1100)
      ).toBeNull();
    }
  });
  it('binds issuer, audience, key, expiration and offer evidence', () => {
    expect(verifyYoiHandoff(signed(claims), keys, 1100)?.cid).toBe(clinic);
    for (const change of [
      { aud: 'works' },
      { exp: 9000 },
      { source: 'priority' },
      { dp: 'restricted_catalog' },
      { iat: 1200 },
      { st: '2026-12-14T01:00:01Z' },
      { st: '2026-12-14T10:00:00.100+09:00' },
      { source: 'organic', proposal_id: menu },
    ])
      expect(
        verifyYoiHandoff(signed({ ...claims, ...change }), keys, 1100)
      ).toBeNull();
    expect(verifyYoiHandoff(signed(claims), {}, 1100)).toBeNull();
    expect(verifyYoiHandoff(signed(claims) + 'x', keys, 1100)).toBeNull();
    expect(verifyYoiHandoff(signed(claims), keys, 1900)).toBeNull();
  });
});
