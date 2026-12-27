import {
  createDashboardSupabaseReadModelClient,
  fetchDashboardReadModel,
} from '@/lib/dashboard/read-model';
import type { Database } from '@/types/supabase';

const { createClient } = jest.requireActual<
  typeof import('@supabase/supabase-js')
>('@supabase/supabase-js');

const clinicId = '123e4567-e89b-12d3-a456-426614174000';
const now = new Date('2026-06-12T00:00:00.000Z');

type Fixtures = {
  revenue?: {
    revenue_date: string;
    total_revenue: number;
    insurance_revenue?: number;
    private_revenue?: number;
  }[];
  reports?: { report_date: string; total_patients: number }[];
  failedTable?: 'daily_reports' | 'daily_revenue_summary';
};

function createMockDashboardClient({
  revenue = [],
  reports = [],
  failedTable,
}: Fixtures = {}) {
  const requests: URL[] = [];
  const db = createClient<Database>('https://db.example.invalid', 'test-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async input => {
        const url = new URL(input instanceof Request ? input.url : input);
        requests.push(url);
        const table = url.pathname.split('/').at(-1);
        if (failedTable && table === failedTable) {
          return Response.json(
            { code: '42501', message: 'denied' },
            { status: 403 }
          );
        }
        if (table === 'daily_reports') return Response.json(reports);
        if (table === 'daily_revenue_summary') return Response.json(revenue);
        return Response.json([]);
      },
    },
  });
  return { client: createDashboardSupabaseReadModelClient(db), requests };
}

function hasPatientAlert(alerts: readonly string[]): boolean {
  return alerts.some(alert => alert.includes('患者数'));
}

describe('dashboard read model', () => {
  it.each([clinicId, '123e4567-e89b-12d3-a456-426614174001'])(
    'sends four scoped requests at JST midnight for %s',
    async scopedClinicId => {
      const { client, requests } = createMockDashboardClient();
      await fetchDashboardReadModel({
        supabase: client,
        clinicId: scopedClinicId,
        now: new Date('2026-12-31T15:00:00Z'),
      });

      expect(requests).toHaveLength(4);
      const reports = requests.find(url =>
        url.pathname.endsWith('/daily_reports')
      );
      const chart = requests.find(url =>
        url.pathname.endsWith('/daily_revenue_summary')
      );
      expect(reports?.searchParams.get('clinic_id')).toBe(
        `eq.${scopedClinicId}`
      );
      expect(reports?.searchParams.get('report_date')).toBe(
        'in.(2027-01-01,2026-12-31)'
      );
      expect(reports?.searchParams.get('select')).toBe(
        'report_date,total_patients'
      );
      expect(chart?.searchParams.get('clinic_id')).toBe(`eq.${scopedClinicId}`);
      expect(chart?.searchParams.get('revenue_date')).toBe('gte.2026-12-25');
      expect(chart?.searchParams.get('order')).toBe('revenue_date.asc');
    }
  );

  it('matches PostgreSQL date keys for years below 1000', async () => {
    const { client, requests } = createMockDashboardClient({
      revenue: [{ revenue_date: '0999-12-31', total_revenue: 2500 }],
      reports: [{ report_date: '0999-12-31', total_patients: 3 }],
    });
    const result = await fetchDashboardReadModel({
      supabase: client,
      clinicId,
      now: new Date('0999-12-31T00:00:00Z'),
    });

    expect(result.dailyData).toMatchObject({ revenue: 2500, patients: 3 });
    const reports = requests.find(url =>
      url.pathname.endsWith('/daily_reports')
    );
    expect(reports?.searchParams.get('report_date')).toBe(
      'in.(0999-12-31,0999-12-30)'
    );
  });

  it('uses daily_reports.total_patients for today patients without querying visits', async () => {
    const { client, requests } = createMockDashboardClient({
      revenue: [
        {
          revenue_date: '2026-06-12',
          total_revenue: 120000,
          insurance_revenue: 40000,
          private_revenue: 80000,
        },
      ],
      reports: [
        { report_date: '2026-06-11', total_patients: 15 },
        { report_date: '2026-06-12', total_patients: 18 },
      ],
    });

    const result = await fetchDashboardReadModel({
      supabase: client,
      clinicId,
      now,
    });

    expect(result.dailyData).toEqual({
      revenue: 120000,
      patients: 18,
      insuranceRevenue: 40000,
      privateRevenue: 80000,
    });
    expect(result.revenueChartData).toEqual([
      {
        name: '2026-06-12',
        総売上: 120000,
        保険診療: 40000,
        自費診療: 80000,
      },
    ]);
    expect(requests.some(url => url.pathname.endsWith('/visits'))).toBe(false);
  });

  it('returns zero patients and no patient alert when today daily report is missing', async () => {
    const { client } = createMockDashboardClient({
      reports: [{ report_date: '2026-06-11', total_patients: 20 }],
    });
    const result = await fetchDashboardReadModel({
      supabase: client,
      clinicId,
      now,
    });
    expect(result.dailyData.patients).toBe(0);
    expect(hasPatientAlert(result.alerts)).toBe(false);
  });

  it('does not emit a patient alert when yesterday daily report is missing', async () => {
    const { client } = createMockDashboardClient({
      reports: [{ report_date: '2026-06-12', total_patients: 3 }],
    });
    const result = await fetchDashboardReadModel({
      supabase: client,
      clinicId,
      now,
    });
    expect(result.dailyData.patients).toBe(3);
    expect(hasPatientAlert(result.alerts)).toBe(false);
  });

  it('compares exact dates and distinguishes zero patients from a missing report', async () => {
    const { client } = createMockDashboardClient({
      revenue: [
        { revenue_date: '2026-06-11', total_revenue: 100 },
        { revenue_date: '2026-06-12', total_revenue: 150 },
        { revenue_date: '2026-06-14', total_revenue: 999 },
      ],
      reports: [
        { report_date: '2026-06-12', total_patients: 0 },
        { report_date: '2026-06-11', total_patients: 20 },
      ],
    });
    const result = await fetchDashboardReadModel({
      supabase: client,
      clinicId,
      now,
    });
    expect(result.dailyData.revenue).toBe(150);
    expect(result.revenueChartData).toHaveLength(3);
    expect(result.alerts).toEqual([
      expect.stringContaining('売上が前日比50%増加'),
      expect.stringContaining('患者数が前日比100%減少'),
    ]);
  });

  it('does not fill revenue gaps with nearby dates', async () => {
    const { client } = createMockDashboardClient({
      revenue: [
        { revenue_date: '2026-06-10', total_revenue: 100 },
        { revenue_date: '2026-06-13', total_revenue: 999 },
      ],
    });
    const result = await fetchDashboardReadModel({
      supabase: client,
      clinicId,
      now,
    });
    expect(result.dailyData.revenue).toBe(0);
    expect(result.alerts).toEqual([]);
  });

  it.each(['daily_reports', 'daily_revenue_summary'] as const)(
    'propagates denied %s reads',
    async failedTable => {
      const { client } = createMockDashboardClient({ failedTable });
      await expect(
        fetchDashboardReadModel({ supabase: client, clinicId, now })
      ).rejects.toMatchObject({ code: '42501' });
    }
  );
});
