import 'server-only';
import { createPublicKey, verify } from 'node:crypto';
import { z } from 'zod';

/** The reservation snapshot is numeric(10,2). */
export function isYoiBookingPrice(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 99999999.99 &&
    value === Number(value.toFixed(2))
  );
}
const amount = z.number().refine(isYoiBookingPrice).nullable();
const headerSchema = z
  .object({
    alg: z.literal('EdDSA'),
    kid: z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),
    typ: z.literal('JWT').optional(),
  })
  .strict();
const schema = z
  .object({
    iss: z.literal('yoi-salon-mcp'),
    aud: z.literal('tiramisu-os-public-booking'),
    v: z.literal(1),
    jti: z.string().regex(/^[A-Za-z0-9_-]{16,64}$/),
    iat: z.number().int(),
    exp: z.number().int(),
    cid: z.string().uuid(),
    mid: z.string().uuid(),
    sid: z.union([z.literal('any'), z.string().uuid()]),
    st: z
      .string()
      .datetime({ offset: true })
      .refine(value => Date.parse(value) % 60_000 === 0),
    qd: z.number().int().positive().max(1440),
    dp: z.enum(['general_catalog', 'restricted_catalog']),
    qp: amount,
    qn: amount,
    srf: z.enum(['web', 'chatgpt', 'claude', 'other_mcp']),
    source: z.enum(['organic', 'priority']).default('organic'),
    agreement_id: z.string().uuid().optional(),
    proposal_id: z.string().uuid().optional(),
    proposal_version: z.string().trim().min(1).max(100).optional(),
  })
  .strict();
export type YoiHandoff = z.output<typeof schema>;

// PostgREST reads each GET RPC argument from a single URL query value.
export function yoiAccessArguments(claims: YoiHandoff) {
  return {
    p_clinic: claims.cid,
    p_menu: claims.mid,
    p_claims: JSON.stringify(claims),
  };
}

function decode(part: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(part)) throw new Error('Invalid encoding');
  const bytes = Buffer.from(part, 'base64url');
  if (bytes.toString('base64url') !== part)
    throw new Error('Noncanonical encoding');
  return bytes;
}
export function verifyYoiHandoff(
  token: string,
  keys: Readonly<Record<string, string>>,
  now = Math.floor(Date.now() / 1000)
): YoiHandoff | null {
  try {
    if (token.length > 4096) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const header = headerSchema.parse(JSON.parse(decode(parts[0]).toString()));
    if (!Object.prototype.hasOwnProperty.call(keys, header.kid)) return null;
    const key = createPublicKey(keys[header.kid]);
    if (
      key.asymmetricKeyType !== 'ed25519' ||
      !verify(
        null,
        Buffer.from(parts[0] + '.' + parts[1]),
        key,
        decode(parts[2])
      )
    )
      return null;
    const c = schema.parse(JSON.parse(decode(parts[1]).toString()));
    if (c.iat > now || c.exp <= now || c.exp <= c.iat || c.exp - c.iat > 900)
      return null;
    if (
      c.dp === 'restricted_catalog'
        ? c.qp !== null || c.qn !== null
        : c.qp === null || c.qn === null
    )
      return null;
    if (
      c.source === 'priority'
        ? !c.agreement_id || !c.proposal_id || !c.proposal_version
        : c.agreement_id || c.proposal_id || c.proposal_version
    )
      return null;
    return c;
  } catch {
    return null;
  }
}
export function readYoiHandoff(token: string) {
  if (process.env.YOI_BOOKING_ENABLED !== 'true') return null;
  try {
    const keys = z
      .record(z.string())
      .parse(JSON.parse(process.env.YOI_BOOKING_PUBLIC_KEYS ?? '{}'));
    return verifyYoiHandoff(token, keys);
  } catch {
    return null;
  }
}
