import { NextRequest } from 'next/server';

import { GET } from '@/app/api/mobile-uiux/home/route';
import type { Database } from '@/types/supabase';

const { createClient } = jest.requireActual<
  typeof import('@supabase/supabase-js')
>('@supabase/supabase-js');

const clinicId = '123e4567-e89b-12d3-a456-426614174000';
const date = '2027-01-01';
const requests: URL[] = [];
let reports: { report_date: string; total_patients: number | null }[] | null;
const mockDb = createClient<Database>(
  'https://db.example.invalid',
  'test-key',
  {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async input => {
        const url = new URL(input instanceof Request ? input.url : input);
        requests.push(url);
        if (url.pathname.endsWith('/daily_reports')) {
          return reports === null
            ? Response.json(
                { code: '42501', message: 'denied' },
                { status: 403 }
              )
            : Response.json(reports);
        }
        return Response.json([]);
      },
    },
  }
);

jest.mock('@/lib/supabase/guards', () => ({
  ensureClinicAccess: async () => ({
    supabase: mockDb,
    permissions: { role: 'staff' },
  }),
}));
jest.mock('@/lib/supabase', () => ({
  createAdminClient: () => mockDb,
}));

function loadHome() {
  return GET(
    new NextRequest(
      `http://localhost/api/mobile-uiux/home?clinic_id=${clinicId}&date=${date}`
    )
  );
}

describe('mobile home report status', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    requests.length = 0;
    process.env = {
      ...originalEnv,
      MOBILE_UIUX_ENABLED: 'true',
      MOBILE_UIUX_REAL_DATA_ENABLED: 'true',
      MOBILE_UIUX_USE_DB_ENTITLEMENTS: 'false',
      MOBILE_UIUX_ALLOWED_CLINIC_IDS: clinicId,
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it.each([
    { patients: 0, submitted: true },
    { patients: null, submitted: true },
    { patients: undefined, submitted: false },
  ])(
    'reuses one scoped report query when patients=$patients',
    async ({ patients, submitted }) => {
      reports = [{ report_date: '2026-12-31', total_patients: 5 }];
      if (patients !== undefined) {
        reports.push({ report_date: date, total_patients: patients });
      }
      const response = await loadHome();

      expect(response.status).toBe(200);
      expect(requests).toHaveLength(5);
      const reportQueries = requests.filter(url =>
        url.pathname.endsWith('/daily_reports')
      );
      expect(reportQueries).toHaveLength(1);
      expect(reportQueries[0]?.searchParams.get('select')).toBe(
        'report_date,total_patients'
      );
      expect(reportQueries[0]?.searchParams.get('clinic_id')).toBe(
        `eq.${clinicId}`
      );
      expect(reportQueries[0]?.searchParams.get('report_date')).toBe(
        'in.(2027-01-01,2026-12-31)'
      );
      const { data } = await response.json();
      expect(data.dashboard.dailyData.patients).toBe(0);
      expect(data.dailyReportStatus).toEqual({
        done: submitted ? 1 : 0,
        review: 0,
        missing: submitted ? 0 : 1,
        rows: [
          { name: '本日の日報', status: submitted ? 'submitted' : 'missing' },
        ],
      });
    }
  );

  it('propagates a denied report query instead of returning missing', async () => {
    reports = null;
    await expect(loadHome()).rejects.toMatchObject({ code: '42501' });
  });
});
