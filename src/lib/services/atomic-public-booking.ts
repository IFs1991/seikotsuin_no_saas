import 'server-only';
import type { YoiHandoff } from './yoi-handoff';
import { createHmac, randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import type { ReservationCreateDTO } from '@/app/api/public/schema';
import type { PublicClinicContext } from '@/lib/supabase/scoped-admin';
import {
  normalizeBookingFormSettings,
  validateBookingFormResponses,
} from '@/lib/booking-form/settings';
import {
  resolvePublicBookingOptions,
  AvailabilityValidationError,
  normalizeClinicHours,
  normalizeBookingCalendar,
  validatePublicBookingInterval,
  PublicBookingTimeValidationError,
} from './public-availability-service';
import {
  buildPublicReservationPricingSnapshot,
  normalizeCustomerPhoneForMatch,
  ReservationCreateError,
  type VerifiedLineCustomerProfile,
} from './public-reservation-service';
import { getLineCredentialsEncryptionStatus } from '@/lib/line/crypto';
import { buildPublicMyPageUrl } from '@/lib/notifications/reservation-notifications';

function failure(status: number, code: string, error: string) {
  return NextResponse.json({ success: false, code, error }, { status });
}

function rpcFailure(code: string) {
  if (code === 'YS010')
    return failure(403, code, 'この予約リンクは利用できません');
  if (code === 'YS007')
    return failure(
      401,
      code,
      'LINEの連携状態が変わりました。再認証してください。'
    );
  if (code === 'YS002')
    return failure(409, code, 'この操作番号は別の予約内容に使用されています。');
  if (code === 'YS008')
    return failure(
      409,
      code,
      '受付条件または料金が変わりました。最新の内容をご確認ください。'
    );
  if (['YS001', 'YS003', '23P01'].includes(code))
    return failure(409, code, '選択した枠を予約できません。');
  if (['55P03', '40P01', '40001'].includes(code))
    return failure(503, code, '同じ操作番号で再送してください。');
  return failure(500, 'BOOKING_FAILED', '予約を処理できませんでした。');
}

export function prepareBookingRequest(
  input: ReservationCreateDTO,
  key: string | null,
  line?: VerifiedLineCustomerProfile
) {
  if (key !== null && !/^[A-Za-z0-9_-]{32,128}$/.test(key)) return null;
  const secret = process.env.PUBLIC_BOOKING_HMAC_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32)
    throw new Error('Booking HMAC secret is missing');
  const hmac = (domain: string, data: unknown) => {
    const digest = createHmac('sha256', secret);
    digest.end(JSON.stringify([domain, data]));
    return digest.read().toString('hex');
  };
  const {
    line_id_token: _idToken,
    turnstile_token,
    channel: _channel,
    consents,
    ...fields
  } = input;
  const identity = line
    ? [line.credentialGenerationId, line.lineUserId]
    : ['web'];
  const normalized = {
    ...fields,
    customer_phone: normalizeCustomerPhoneForMatch(fields.customer_phone),
    start_time: new Date(fields.start_time).toISOString(),
    consents: Object.entries(consents).sort(([a], [b]) => a.localeCompare(b)),
  };
  const p_key = hmac('booking-key-v1', [input.clinic_id, key ?? randomUUID()]);
  const p_digest = hmac('booking-input-v1', [identity, normalized]);
  const hex = hmac('booking-captcha-v1', [p_key, p_digest, turnstile_token]);
  const captchaKey = [
    hex.slice(0, 8),
    hex.slice(8, 12),
    '8' + hex.slice(13, 16),
    'a' + hex.slice(17, 20),
    hex.slice(20, 32),
  ].join('-');
  return { p_key, p_digest, captchaKey };
}

type ReceiptKey = NonNullable<ReturnType<typeof prepareBookingRequest>>;
export async function bookingReplay(
  ctx: PublicClinicContext,
  clinicId: string,
  key: ReceiptKey,
  line?: VerifiedLineCustomerProfile,
  handoff?: YoiHandoff
) {
  const result = handoff
    ? await ctx.client.rpc('get_yoi_booking_replay_v1', {
        p_clinic: clinicId,
        p_key: key.p_key,
        p_digest: key.p_digest,
        p_generation: line?.credentialGenerationId,
        p_claims: handoff,
      })
    : await ctx.client.rpc('get_public_booking_replay_v1', {
        p_clinic: clinicId,
        p_key: key.p_key,
        p_digest: key.p_digest,
        p_generation: line?.credentialGenerationId,
      });
  if (result.error) return rpcFailure(result.error.code);
  return result.data
    ? NextResponse.json({ success: true, data: result.data }, { status: 201 })
    : null;
}

export async function createAtomicBooking(
  ctx: PublicClinicContext,
  clinicId: string,
  input: ReservationCreateDTO,
  key: ReceiptKey,
  line?: VerifiedLineCustomerProfile,
  handoff?: YoiHandoff
) {
  const { client } = ctx;
  const [settings, menu, staff] = await Promise.all([
    client
      .from('clinic_settings')
      .select('category,settings')
      .eq('clinic_id', clinicId)
      .in('category', ['clinic_hours', 'booking_calendar', 'booking_form']),
    client
      .from('menus')
      .select('price,duration_minutes,options')
      .eq('clinic_id', clinicId)
      .eq('id', input.menu_id)
      .eq('is_public', true)
      .eq('is_active', true)
      .eq('is_deleted', false)
      .maybeSingle(),
    input.resource_id === 'any'
      ? null
      : client
          .from('resources')
          .select('nomination_fee')
          .eq('id', input.resource_id)
          .eq('clinic_id', clinicId)
          .eq('is_bookable', true)
          .eq('is_active', true)
          .eq('is_deleted', false)
          .maybeSingle(),
  ]);
  if (settings.error || menu.error || staff?.error)
    return failure(
      503,
      'BOOKING_LOOKUP_FAILED',
      '受付条件を確認できませんでした。'
    );
  if (!menu.data || (staff && !staff.data))
    return failure(
      404,
      'UNAVAILABLE',
      'メニューまたは担当者を選択できません。'
    );
  const category = (name: string) =>
    settings.data.find(row => row.category === name)?.settings ?? null;
  const hours = category('clinic_hours'),
    calendar = category('booking_calendar'),
    form = category('booking_form');
  let selected;
  try {
    selected = resolvePublicBookingOptions(menu.data.options, input.option_ids);
  } catch (error) {
    if (error instanceof AvailabilityValidationError)
      return failure(409, 'OPTION_CHANGED', error.message);
    throw error;
  }
  const duration =
    menu.data.duration_minutes +
    selected.reduce((sum, option) => sum + option.durationDeltaMinutes, 0);
  if (!Number.isSafeInteger(duration) || duration <= 0)
    return failure(409, 'OPTION_CHANGED', 'Invalid duration');
  const start = new Date(input.start_time),
    end = new Date(start.getTime() + duration * 60000);
  try {
    validatePublicBookingInterval(
      start.toISOString(),
      end.toISOString(),
      normalizeClinicHours(hours),
      normalizeBookingCalendar(calendar),
      new Date()
    );
  } catch (error) {
    if (error instanceof PublicBookingTimeValidationError)
      return failure(400, 'INVALID_TIME', error.message);
    throw error;
  }
  const formSettings = normalizeBookingFormSettings(form);
  if (
    handoff &&
    ((formSettings.staffSelection === 'required' &&
      input.resource_id === 'any') ||
      (formSettings.staffSelection === 'hidden' && input.resource_id !== 'any'))
  )
    return rpcFailure('YS010');
  const intake = validateBookingFormResponses({
    settings: formSettings,
    standardFields: {
      nameKana: input.customer_name_kana,
      phone: input.customer_phone,
      email: input.customer_email,
      birthDate: input.birth_date,
      gender: input.gender,
      notes: input.notes,
    },
    responses: input.intake_responses.flatMap(r =>
      r.id && r.value !== undefined ? [{ id: r.id, value: r.value }] : []
    ),
    consents: input.consents,
  });
  if (intake.ok === false) return failure(400, 'INVALID_FORM', intake.message);
  let total: number;
  try {
    const snapshot = buildPublicReservationPricingSnapshot({
      menuPrice: menu.data.price,
      staffNominationFee: staff?.data?.nomination_fee ?? 0,
      isStaffRequested: input.resource_id !== 'any',
    });
    total = selected.reduce(
      (sum, option) => sum + option.priceDelta,
      snapshot.price
    );
  } catch (error) {
    if (error instanceof ReservationCreateError) return rpcFailure('YS008');
    throw error;
  }
  if (!Number.isFinite(total) || total < 0) return rpcFailure('YS008');
  const booking = {
    menu_id: input.menu_id,
    staff_id: input.resource_id === 'any' ? null : input.resource_id,
    start_time: start.toISOString(),
    end_time: end.toISOString(),
    option_ids: input.option_ids ?? [],
    expected_price: input.expected_price ?? Number(total.toFixed(2)),
    name: input.customer_name,
    phone: normalizeCustomerPhoneForMatch(input.customer_phone),
    email: input.customer_email ?? null,
    notes: input.notes ?? null,
    generation: line?.credentialGenerationId ?? null,
    line_user_id: line?.lineUserId ?? null,
    display_name: line?.displayName ?? null,
    my_page_url: buildPublicMyPageUrl(clinicId) ?? null,
    line_ready: getLineCredentialsEncryptionStatus() === 'ready',
    campaign_id: input.campaign_id ?? null,
    hours,
    calendar,
    form,
    intake: intake.snapshots.map(s => ({
      id: s.id,
      label: s.label,
      value: s.value,
    })),
    intake_summary: intake.snapshots.map(
      s =>
        s.label +
        ': ' +
        (Array.isArray(s.value)
          ? s.value.join(', ')
          : typeof s.value === 'boolean'
            ? s.value
              ? 'はい'
              : 'いいえ'
            : s.value)
    ),
  };
  const result = handoff
    ? await client.rpc('create_yoi_booking_v1', {
        p_clinic: clinicId,
        p_key: key.p_key,
        p_digest: key.p_digest,
        p_booking: booking,
        p_claims: handoff,
      })
    : await client.rpc('create_public_reservation_v1', {
        p_clinic: clinicId,
        p_key: key.p_key,
        p_digest: key.p_digest,
        p_booking: booking,
      });
  if (result.error) return rpcFailure(result.error.code);
  return NextResponse.json(
    { success: true, data: result.data },
    { status: 201 }
  );
}
