import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';
import { requireLocalCore100Environment } from './core100-helpers';

test.use({ storageState: { cookies: [], origins: [] } });

const OPEN_EVERY_DAY_HOURS = {
  hoursByDay: {
    sunday: { isOpen: true, timeSlots: [{ start: '09:00', end: '19:00' }] },
    monday: { isOpen: true, timeSlots: [{ start: '09:00', end: '19:00' }] },
    tuesday: { isOpen: true, timeSlots: [{ start: '09:00', end: '19:00' }] },
    wednesday: { isOpen: true, timeSlots: [{ start: '09:00', end: '19:00' }] },
    thursday: { isOpen: true, timeSlots: [{ start: '09:00', end: '19:00' }] },
    friday: { isOpen: true, timeSlots: [{ start: '09:00', end: '19:00' }] },
    saturday: { isOpen: true, timeSlots: [{ start: '09:00', end: '19:00' }] },
  },
  holidays: [],
  specialClosures: [],
};

const WORKING_HOURS_ALL_DAYS = {
  sunday: { start: '09:00', end: '19:00' },
  monday: { start: '09:00', end: '19:00' },
  tuesday: { start: '09:00', end: '19:00' },
  wednesday: { start: '09:00', end: '19:00' },
  thursday: { start: '09:00', end: '19:00' },
  friday: { start: '09:00', end: '19:00' },
  saturday: { start: '09:00', end: '19:00' },
};

test('公開予約UIの提示総額(メニュー+指名料)とDB保存snapshot・来院後集計が一致する', async ({
  page,
  baseURL,
}) => {
  test.setTimeout(120_000);
  requireLocalCore100Environment(baseURL);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'Local Supabase credentials are required for public booking price snapshot E2E.'
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const clinicId = randomUUID();
  const menuId = randomUUID();
  const staffId = randomUUID();
  let createdReservationId: string | null = null;
  let createdCustomerId: string | null = null;

  try {
    const { error: clinicError } = await supabase.from('clinics').insert({
      id: clinicId,
      name: `E2E 料金検証院 ${clinicId.slice(0, 8)}`,
      is_active: true,
    });
    if (clinicError) {
      throw new Error(`Failed to seed clinic: ${clinicError.message}`);
    }

    const { error: settingsError } = await supabase
      .from('clinic_settings')
      .insert([
        {
          clinic_id: clinicId,
          category: 'booking_calendar',
          settings: {
            allowOnlineBooking: true,
            slotMinutes: 30,
            minAdvanceBookingHours: 0,
            maxAdvanceBookingDays: 14,
          },
        },
        {
          clinic_id: clinicId,
          category: 'clinic_hours',
          settings: OPEN_EVERY_DAY_HOURS,
        },
        {
          clinic_id: clinicId,
          category: 'booking_form',
          settings: {
            fields: {
              nameKana: { enabled: false, required: false },
              phone: { enabled: true, required: true },
              email: { enabled: false, required: false },
              birthDate: { enabled: false, required: false },
              gender: { enabled: false, required: false },
              notes: { enabled: true, required: false },
            },
            staffSelection: 'optional',
            questions: [],
            consents: [],
            completionMessage: '',
          },
        },
      ]);
    if (settingsError) {
      throw new Error(
        `Failed to seed clinic_settings: ${settingsError.message}`
      );
    }

    const { error: menuError } = await supabase.from('menus').insert({
      id: menuId,
      clinic_id: clinicId,
      name: 'E2E標準施術',
      description: '料金snapshot検証用メニュー',
      price: 5000,
      duration_minutes: 60,
      is_insurance_applicable: false,
      is_active: true,
      is_public: true,
      is_deleted: false,
    });
    if (menuError) {
      throw new Error(`Failed to seed menu: ${menuError.message}`);
    }

    const { error: resourceError } = await supabase.from('resources').insert({
      id: staffId,
      clinic_id: clinicId,
      name: 'E2E指名スタッフ',
      type: 'staff',
      nomination_fee: 1500,
      max_concurrent: 1,
      display_order: 1,
      working_hours: WORKING_HOURS_ALL_DAYS,
      is_active: true,
      is_bookable: true,
      is_deleted: false,
    });
    if (resourceError) {
      throw new Error(`Failed to seed resource: ${resourceError.message}`);
    }

    // 1. Open public booking page and select menu (5,000円)
    await page.goto(`/booking/${clinicId}`);
    await expect(
      page.getByRole('heading', { name: 'メニューを選択' })
    ).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText('5,000円')).toBeVisible();
    await page.getByRole('button', { name: /次へ/ }).click();

    // 2. Verify staff nomination fee (+1,500円) is shown and select nominated staff
    await expect(
      page.getByRole('heading', { name: '担当者を選択' })
    ).toBeVisible();
    await expect(page.getByText('指名料 +1,500円')).toBeVisible();
    const staffAvailabilityResponse = page.waitForResponse(
      response =>
        response.url().includes('/api/public/availability') &&
        response.url().includes(`resource_id=${staffId}`) &&
        response.ok(),
      { timeout: 30_000 }
    );
    await page.getByRole('button', { name: /E2E指名スタッフ/ }).click();
    await staffAvailabilityResponse;
    await page.getByRole('button', { name: /次へ/ }).click();

    // 3. Pick tomorrow's date and the first available slot (always future in JST)
    await expect(
      page.getByRole('heading', { name: '日時を選択' })
    ).toBeVisible();
    const dateButtons = page.locator('section .overflow-x-auto button');
    await expect(dateButtons.nth(1)).toBeVisible();
    await dateButtons.nth(1).click();
    const slotButton = page
      .locator('section button:not([disabled])')
      .filter({ hasText: /^\d{2}:\d{2}$/ })
      .first();
    await expect(slotButton).toBeVisible();
    await slotButton.click();
    const nextButton = page.getByRole('button', { name: /次へ/ });
    await expect(nextButton).toBeEnabled();
    await nextButton.click();

    // 4. Enter patient details
    await expect(
      page.getByRole('heading', { name: '患者情報を入力' })
    ).toBeVisible();
    await page.getByPlaceholder('山田 太郎').fill('公開予約 料金検証');
    await page.getByPlaceholder('09012345678').fill('09018801880');
    await page.getByRole('button', { name: /次へ/ }).click();

    // 5. Confirmation step must display total (6,500円) and breakdown matching saved amount
    await expect(page.getByRole('heading', { name: '確認' })).toBeVisible();
    await expect(page.getByText('6,500円')).toBeVisible();
    await expect(
      page.getByText('内訳: メニュー 5,000円 + 指名料 1,500円')
    ).toBeVisible();

    // 6. Submit booking and capture reservation ID
    await page.getByRole('button', { name: '予約リクエストを送信' }).click();
    await expect(
      page.getByText('予約リクエストを受け付けました。')
    ).toBeVisible({ timeout: 30_000 });
    const reservationNumberText = await page
      .getByText(/予約番号:\s*[0-9a-f-]{36}/i)
      .textContent();
    const matchedId = reservationNumberText?.match(/[0-9a-f-]{36}/i)?.[0];
    expect(matchedId).toBeTruthy();
    createdReservationId = matchedId!;

    // 7. Verify DB snapshot matches displayed total (6500) and nomination fee (1500), actual_price=NULL
    const { data: savedReservation, error: reservationFetchError } =
      await supabase
        .from('reservations')
        .select(
          'id, customer_id, price, actual_price, staff_nomination_fee, is_staff_requested, status'
        )
        .eq('id', createdReservationId)
        .eq('clinic_id', clinicId)
        .single();
    if (reservationFetchError || !savedReservation) {
      throw new Error(
        `Failed to fetch saved reservation: ${reservationFetchError?.message}`
      );
    }
    createdCustomerId = savedReservation.customer_id;
    expect(Number(savedReservation.price)).toBe(6500);
    expect(Number(savedReservation.staff_nomination_fee)).toBe(1500);
    expect(savedReservation.is_staff_requested).toBe(true);
    expect(savedReservation.actual_price).toBeNull();

    // 8. Edit master prices AFTER booking, then transition to arrived and verify downstream views agree on 6500
    const { error: menuUpdateError } = await supabase
      .from('menus')
      .update({ price: 8000 })
      .eq('id', menuId)
      .eq('clinic_id', clinicId);
    if (menuUpdateError) throw new Error(menuUpdateError.message);

    const { error: resourceUpdateError } = await supabase
      .from('resources')
      .update({ nomination_fee: 3000 })
      .eq('id', staffId)
      .eq('clinic_id', clinicId);
    if (resourceUpdateError) throw new Error(resourceUpdateError.message);

    const { error: arriveError } = await supabase
      .from('reservations')
      .update({ status: 'arrived' })
      .eq('id', createdReservationId)
      .eq('clinic_id', clinicId);
    if (arriveError) throw new Error(arriveError.message);

    const { data: reportItem, error: reportItemError } = await supabase
      .from('daily_report_items')
      .select('fee, daily_report_id')
      .eq('reservation_id', createdReservationId)
      .eq('clinic_id', clinicId)
      .single();
    if (reportItemError || !reportItem) {
      throw new Error(
        `Failed to fetch synced daily_report_items: ${reportItemError?.message}`
      );
    }
    expect(Number(reportItem.fee)).toBe(6500);

    const { data: patientSummary, error: summaryError } = await supabase
      .from('patient_visit_summary')
      .select('total_revenue, visit_count')
      .eq('patient_id', createdCustomerId)
      .eq('clinic_id', clinicId)
      .single();
    if (summaryError || !patientSummary) {
      throw new Error(
        `Failed to fetch patient_visit_summary: ${summaryError?.message}`
      );
    }
    expect(Number(patientSummary.total_revenue)).toBe(6500);
    expect(Number(patientSummary.visit_count)).toBe(1);
  } finally {
    if (createdReservationId) {
      await supabase
        .from('reservations')
        .update({ status: 'cancelled', is_deleted: true })
        .eq('id', createdReservationId)
        .eq('clinic_id', clinicId);
    }
    if (createdCustomerId) {
      await supabase
        .from('customers')
        .update({ is_deleted: true })
        .eq('id', createdCustomerId)
        .eq('clinic_id', clinicId);
    }
    await supabase
      .from('clinics')
      .update({ is_active: false })
      .eq('id', clinicId);
  }
});
