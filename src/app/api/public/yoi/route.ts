import { normalizeBookingFormSettings } from '@/lib/booking-form/settings';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  ClinicInactiveError,
  ClinicNotFoundError,
  createPublicClinicContext,
} from '@/lib/supabase/scoped-admin';
import {
  isYoiBookingPrice,
  readYoiHandoff,
  yoiAccessArguments,
} from '@/lib/services/yoi-handoff';
import {
  atomicBookingEnabled,
  atomicBookingSuspended,
} from '@/lib/services/public-booking-rollout';
import {
  PublicAvailabilityService,
  filterBookableSlots,
  AvailabilityValidationError,
  AvailabilityResourceNotFoundError,
  AvailabilityMenuNotFoundError,
  AvailabilityBookingDisabledError,
} from '@/lib/services/public-availability-service';
import { availabilityQuerySchema } from '../schema';
import { JST_OFFSET_MS, toJSTDateString } from '@/lib/jst';

const json = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
const unavailable = () =>
  json({ success: false, error: '掲載または予約枠を利用できません' }, 404);
export async function GET(request: NextRequest) {
  if (
    process.env.YOI_BOOKING_ENABLED !== 'true' ||
    !atomicBookingEnabled() ||
    atomicBookingSuspended()
  )
    return unavailable();
  const query = new URL(request.url).searchParams;
  const clinic = z.string().uuid().safeParse(query.get('clinic_id'));
  if (!clinic.success) return unavailable();
  const token = request.headers.get('X-Yoi-Handoff');
  const claims = token ? readYoiHandoff(token) : null;
  if (token && (!claims || claims.cid !== clinic.data)) return unavailable();
  if (!claims && query.has('resource_id')) return unavailable();
  try {
    const ctx = await createPublicClinicContext(clinic.data);
    const menu = claims?.mid ?? query.get('menu_id');
    if (menu && !z.string().uuid().safeParse(menu).success)
      return unavailable();
    const catalog = await ctx.client.rpc(
      'yoi_booking_catalog_v1',
      { p_clinic: clinic.data, ...(menu ? { p_menu: menu } : {}) },
      { get: true }
    );
    if (catalog.error) throw new Error('Catalog unavailable');
    const listings = catalog.data.filter(
      row =>
        row.display_policy === 'restricted_catalog' ||
        (row.display_policy === 'general_catalog' &&
          isYoiBookingPrice(row.price))
    );
    const first = listings[0];
    if (!first || (claims && first.display_policy !== claims.dp))
      return unavailable();
    if (claims) {
      const grant = await ctx.client.rpc(
        'yoi_booking_access_v1',
        yoiAccessArguments(claims),
        { get: true }
      );
      if (grant.error || grant.data !== true) return unavailable();
    }
    const date = claims
      ? toJSTDateString(new Date(claims.st))
      : query.get('date');
    if (!date)
      return json({
        success: true,
        data: {
          clinic_name: first.clinic_name,
          menus: listings.map(m => ({
            id: m.menu_id,
            name: m.menu_name,
            duration_minutes: m.duration_minutes,
            price: m.display_policy === 'general_catalog' ? m.price : null,
            display_policy: m.display_policy,
          })),
        },
      });
    const staff = claims?.sid ?? 'any';
    const parsed = availabilityQuerySchema.safeParse({
      clinic_id: clinic.data,
      menu_id: menu,
      resource_id: staff,
      date_from: date,
      date_to: date,
    });
    if (!parsed.success || !menu) return unavailable();
    const availability = await new PublicAvailabilityService(
      ctx.client,
      clinic.data
    ).getAvailability({
      menuId: menu,
      resourceId: staff,
      dateFrom: date,
      dateTo: date,
    });
    await filterBookableSlots(ctx.client, clinic.data, menu, availability);
    const times = availability.days.flatMap(d =>
      d.slots.filter(s => s.available).map(s => s.start)
    );
    if (!claims)
      return json({
        success: true,
        data: { clinic_id: clinic.data, menu_id: menu, date, times },
      });
    const time = new Date(Date.parse(claims.st) + JST_OFFSET_MS)
      .toISOString()
      .slice(11, 16);
    if (!times.includes(time) || first.duration_minutes !== claims.qd)
      return unavailable();
    const form = await ctx.client
      .from('clinic_settings')
      .select('settings')
      .eq('clinic_id', clinic.data)
      .eq('category', 'booking_form')
      .maybeSingle();
    if (form.error) return unavailable();
    const selection = normalizeBookingFormSettings(
      form.data?.settings
    ).staffSelection;
    if (
      (selection === 'required' && staff === 'any') ||
      (selection === 'hidden' && staff !== 'any')
    )
      return unavailable();
    const resource =
      staff === 'any'
        ? null
        : await ctx.client
            .from('resources')
            .select('id,nomination_fee')
            .eq('clinic_id', clinic.data)
            .eq('id', staff)
            .maybeSingle();
    if (staff !== 'any' && (!resource?.data || resource.error))
      return unavailable();
    const fee = resource?.data?.nomination_fee ?? 0;
    if (
      claims.dp === 'general_catalog' &&
      (!isYoiBookingPrice(fee) ||
        claims.qn !== fee ||
        claims.qp !== Number((first.price + fee).toFixed(2)))
    )
      return unavailable();
    return json({
      success: true,
      data: {
        clinic_name: first.clinic_name,
        display_policy: claims.dp,
        menu: {
          id: menu,
          name: first.menu_name,
          duration_minutes: first.duration_minutes,
          price: claims.dp === 'general_catalog' ? first.price : null,
        },
        resource: resource?.data
          ? {
              id: staff,
              name: '指名スタッフ',
              type: 'staff',
              max_concurrent: 1,
              nomination_fee: claims.dp === 'general_catalog' ? fee : null,
            }
          : null,
        date,
        time,
      },
    });
  } catch (error) {
    if (
      error instanceof ClinicInactiveError ||
      error instanceof ClinicNotFoundError ||
      error instanceof AvailabilityValidationError ||
      error instanceof AvailabilityResourceNotFoundError ||
      error instanceof AvailabilityMenuNotFoundError ||
      error instanceof AvailabilityBookingDisabledError
    )
      return unavailable();
    return json({ success: false, error: '掲載情報を取得できません' }, 503);
  }
}
