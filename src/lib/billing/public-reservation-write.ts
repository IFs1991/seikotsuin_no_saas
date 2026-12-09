import 'server-only';
import type { ReservationCreateDTO } from '@/app/api/public/schema';
import { AppError, ERROR_CODES } from '@/lib/error-handler';
import type { PublicClinicContext } from '@/lib/supabase/scoped-admin';
import { readYoiHandoff, yoiAccessArguments } from '@/lib/services/yoi-handoff';
import { atomicBookingEnabled } from '@/lib/services/public-booking-rollout';
import { ensureBusinessWriteAccess } from './business-write';

export async function ensurePublicReservationWriteAccess(
  ctx: PublicClinicContext,
  input: ReservationCreateDTO
) {
  const denied = () =>
    new AppError(ERROR_CODES.FORBIDDEN, 'この予約リンクは利用できません', 403);
  if (ctx.clinicId !== input.clinic_id) throw denied();
  if (!input.handoff_token) {
    await ensureBusinessWriteAccess({
      client: ctx.client,
      targetClinicId: ctx.clinicId,
    });
    return null;
  }
  const handoff = readYoiHandoff(input.handoff_token);
  if (
    !atomicBookingEnabled() ||
    !handoff ||
    handoff.cid !== ctx.clinicId ||
    handoff.mid !== input.menu_id ||
    handoff.sid !== input.resource_id ||
    Date.parse(handoff.st) !== Date.parse(input.start_time) ||
    (handoff.dp === 'restricted_catalog' &&
      input.expected_price !== undefined) ||
    input.availability_event_id ||
    input.campaign_id ||
    input.option_ids?.length
  )
    throw denied();
  const grant = await ctx.client.rpc(
    'yoi_booking_access_v1',
    yoiAccessArguments(handoff),
    { get: true }
  );
  if (grant.error || grant.data !== true) throw denied();
  return handoff;
}
