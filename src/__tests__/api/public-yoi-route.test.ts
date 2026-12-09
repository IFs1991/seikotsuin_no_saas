import { NextRequest } from 'next/server';
import { GET } from '@/app/api/public/yoi/route';
import type { YoiHandoff } from '@/lib/services/yoi-handoff';

const mockContext = jest.fn();
const mockVerify = jest.fn();
const mockAvailability = jest.fn();
jest.mock('@/lib/supabase/scoped-admin', () => ({
  ...jest.requireActual('@/lib/supabase/scoped-admin'),
  createPublicClinicContext: (...args: unknown[]) => mockContext(...args),
}));
jest.mock('@/lib/services/yoi-handoff', () => ({
  ...jest.requireActual('@/lib/services/yoi-handoff'),
  readYoiHandoff: (...args: unknown[]) => mockVerify(...args),
}));
jest.mock('@/lib/services/public-availability-service', () => ({
  ...jest.requireActual('@/lib/services/public-availability-service'),
  PublicAvailabilityService: jest.fn().mockImplementation(() => ({
    getAvailability: (...args: unknown[]) => mockAvailability(...args),
  })),
  filterBookableSlots: jest.fn(),
}));

const clinic = '00000000-0000-4000-8000-000000000101';
const menu = '00000000-0000-4000-8000-000000000201';
const staff = '00000000-0000-4000-8000-000000000301';
const originalFlag = process.env.YOI_BOOKING_ENABLED;
const originalAtomic = process.env.PUBLIC_BOOKING_ATOMIC_V1;
const query = () =>
  new NextRequest(`https://example.test/api/public/yoi?clinic_id=${clinic}`, {
    headers: { 'X-Yoi-Handoff': 'synthetic-offer' },
  });

function prepareOffer(
  policy: YoiHandoff['dp'],
  price: number | null,
  fee: number,
  granted = true
) {
  mockVerify.mockReturnValue({
    cid: clinic,
    mid: menu,
    sid: staff,
    st: '2099-01-07T01:00:00Z',
    qd: 30,
    dp: policy,
    qp: policy === 'general_catalog' ? 0.3 : null,
    qn: policy === 'general_catalog' ? 0.2 : null,
  });
  mockAvailability.mockResolvedValue({
    days: [{ slots: [{ start: '10:00', available: true }] }],
  });
  const rpc = jest.fn((name: string) => ({
    data:
      name === 'yoi_booking_access_v1'
        ? granted
        : [
            {
              clinic_name: '掲載店舗',
              menu_name: '掲載メニュー',
              menu_id: menu,
              duration_minutes: 30,
              price,
              display_policy: policy,
            },
          ],
    error: null,
  }));
  mockContext.mockResolvedValue({
    clinicId: clinic,
    client: {
      rpc,
      from(table: string) {
        const queryBuilder = {
          select: () => queryBuilder,
          eq: () => queryBuilder,
          maybeSingle: async () => ({
            data:
              table === 'resources'
                ? { id: staff, nomination_fee: fee }
                : { settings: {} },
            error: null,
          }),
        };
        return queryBuilder;
      },
    },
  });
}

describe('GET /api/public/yoi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.YOI_BOOKING_ENABLED = 'true';
    process.env.PUBLIC_BOOKING_ATOMIC_V1 = 'true';
  });
  afterEach(() => {
    if (originalFlag === undefined) delete process.env.YOI_BOOKING_ENABLED;
    else process.env.YOI_BOOKING_ENABLED = originalFlag;
    if (originalAtomic === undefined)
      delete process.env.PUBLIC_BOOKING_ATOMIC_V1;
    else process.env.PUBLIC_BOOKING_ATOMIC_V1 = originalAtomic;
  });
  it('compares the approved total with two-decimal precision', async () => {
    prepareOffer('general_catalog', 0.1, 0.2);
    const response = await GET(query());
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      data: {
        display_policy: 'general_catalog',
        menu: { price: 0.1 },
        resource: { nomination_fee: 0.2 },
      },
    });
  });
  it('shows a restricted offer without disclosing either price in the DTO', async () => {
    prepareOffer('restricted_catalog', null, 300);
    const response = await GET(query());
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(await response.json()).toMatchObject({
      data: {
        display_policy: 'restricted_catalog',
        menu: { price: null },
        resource: { nomination_fee: null },
      },
    });
  });
  it('rejects a revoked offer before loading availability or returning clinic data', async () => {
    prepareOffer('general_catalog', 0.1, 0.2, false);
    const response = await GET(query());
    expect(response.status).toBe(404);
    expect(mockAvailability).not.toHaveBeenCalled();
    expect(await response.json()).not.toHaveProperty('data');
  });
  it('only publishes aggregated availability to unsigned catalog requests', async () => {
    prepareOffer('general_catalog', 0.1, 0.2);
    const url = new URL('https://example.test/api/public/yoi');
    url.search = new URLSearchParams({
      clinic_id: clinic,
      menu_id: menu,
      date: '2099-01-07',
    }).toString();
    url.searchParams.set('resource_id', staff);
    expect((await GET(new NextRequest(url))).status).toBe(404);
    expect(mockAvailability).not.toHaveBeenCalled();
    url.searchParams.delete('resource_id');
    const response = await GET(new NextRequest(url));
    expect(response.status).toBe(200);
    expect(mockAvailability).toHaveBeenCalledWith(
      expect.objectContaining({ resourceId: 'any' })
    );
    expect((await response.json()).data).toEqual({
      clinic_id: clinic,
      menu_id: menu,
      date: '2099-01-07',
      times: ['10:00'],
    });
  });
});
