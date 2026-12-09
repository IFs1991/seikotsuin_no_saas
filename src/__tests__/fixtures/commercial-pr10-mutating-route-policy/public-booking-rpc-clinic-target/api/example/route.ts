import { z } from 'zod';
import { processApiRequest } from '@/lib/api-helpers';
import { canAccessClinicScope } from '@/lib/supabase';

const schema = z.object({
  checkedClinic: z.string().min(1),
  targetClinic: z.string().min(1),
});
const store = { rpc: (_name: string, _args: unknown) => undefined };

export async function POST(request: Request): Promise<Response> {
  const auth = await processApiRequest(request);
  if (!auth.success) return auth.error;
  const input = schema.parse(await request.json());
  if (!canAccessClinicScope(auth.permissions, input.checkedClinic)) {
    return new Response(null, { status: 403 });
  }
  store.rpc('create_public_reservation_v1', {
    p_clinic: input.targetClinic,
    p_key: 'fixture-key',
    p_digest: 'fixture-digest',
    p_booking: {},
  });
  return new Response(null, { status: 204 });
}

export async function PATCH(request: Request): Promise<Response> {
  const auth = await processApiRequest(request);
  if (!auth.success) return auth.error;
  const input = schema.parse(await request.json());
  if (!canAccessClinicScope(auth.permissions, input.checkedClinic)) {
    return new Response(null, { status: 403 });
  }
  store.rpc('get_public_booking_replay_v1', {
    p_clinic: input.targetClinic,
    p_key: 'fixture-key',
    p_digest: 'fixture-digest',
  });
  return new Response(null, { status: 204 });
}

export async function PUT(request: Request): Promise<Response> {
  const auth = await processApiRequest(request);
  if (!auth.success) return auth.error;
  const input = schema.parse(await request.json());
  if (!canAccessClinicScope(auth.permissions, input.checkedClinic)) {
    return new Response(null, { status: 403 });
  }
  store.rpc('create_yoi_booking_v1', { p_clinic: input.targetClinic });
  return new Response(null, { status: 204 });
}

export async function DELETE(request: Request): Promise<Response> {
  const auth = await processApiRequest(request);
  if (!auth.success) return auth.error;
  const input = schema.parse(await request.json());
  if (!canAccessClinicScope(auth.permissions, input.checkedClinic)) {
    return new Response(null, { status: 403 });
  }
  store.rpc('get_yoi_booking_replay_v1', { p_clinic: input.targetClinic });
  return new Response(null, { status: 204 });
}
