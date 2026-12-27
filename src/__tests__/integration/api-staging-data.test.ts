/** @jest-environment node */

import { NextRequest } from 'next/server';
import { GET as getDashboard } from '@/app/api/dashboard/route';
import { GET as getPatients } from '@/app/api/patients/route';
import { GET as getDailyReports } from '@/app/api/daily-reports/route';
import { addJSTCalendarDays } from '@/lib/jst';
import { toJstDateKey } from '@/lib/manager-dashboard';
import { ensureClinicAccess } from '@/lib/supabase/guards';
import { AuditLogger, getRequestInfo } from '@/lib/audit-logger';
import type { PatientVisitSummaryRow } from '@/lib/services/patient-analysis-service';

const mockCreateAdminClient = jest.fn();

jest.mock('@/lib/supabase', () => ({
  ...jest.requireActual('@/lib/supabase'),
  createAdminClient: (...args: unknown[]) => mockCreateAdminClient(...args),
}));

jest.mock('@/lib/supabase/guards', () => ({
  ensureClinicAccess: jest.fn(),
}));

jest.mock('@/lib/audit-logger', () => ({
  AuditLogger: { logDataAccess: jest.fn() },
  getRequestInfo: jest.fn(),
}));

describe('API integration with Supabase staging data mocks', () => {
  const ensureClinicAccessMock = ensureClinicAccess as jest.Mock;
  const auditLogMock = AuditLogger.logDataAccess as jest.Mock;
  const requestInfoMock = getRequestInfo as jest.Mock;

  beforeEach(() => {
    jest.resetAllMocks();
    requestInfoMock.mockReturnValue({
      ipAddress: '127.0.0.1',
      userAgent: 'jest',
    });
    auditLogMock.mockResolvedValue();
  });

  it('returns dashboard data aggregated from Supabase views', async () => {
    const clinicId = '11111111-1111-4111-8111-111111111111';
    const dailyRevenue = {
      total_revenue: 147000,
      insurance_revenue: 62000,
      private_revenue: 85000,
    };
    const yesterdayRevenue = {
      total_revenue: 120000,
      insurance_revenue: 50000,
      private_revenue: 70000,
    };
    const today = toJstDateKey(new Date());
    const revenueTrend = [
      { revenue_date: addJSTCalendarDays(today, -1), ...yesterdayRevenue },
      { revenue_date: today, ...dailyRevenue },
    ];
    const visits = [
      { patient_id: 'p1' },
      { patient_id: 'p2' },
      { patient_id: 'p3' },
    ];
    const yesterdayVisits = [{ patient_id: 'p1' }, { patient_id: 'p2' }];
    const aiComment = {
      id: 'comment-1',
      clinic_id: clinicId,
      comment_date: '2025-09-27',
      summary: '順調です',
      good_points: '離脱率低下',
      improvement_points: '夜間枠拡充',
      suggestion_for_tomorrow: '平日夜に枠追加',
      created_at: '2025-09-27T22:10:00+09:00',
    };
    const heatmap = [
      { hour_of_day: 10, day_of_week: 5, visit_count: 4, avg_revenue: 5000 },
    ];

    const supabase = createDashboardSupabaseMock({
      clinicId,
      revenueTrend,
      visits,
      yesterdayVisits,
      aiComment,
      heatmap,
    });
    mockCreateAdminClient.mockReturnValue(supabase);

    ensureClinicAccessMock.mockResolvedValue({
      supabase,
      user: { id: 'user-1', email: 'manager@example.com', clinic_id: clinicId },
    });

    const request = new NextRequest(
      `http://localhost/api/dashboard?clinic_id=${clinicId}`
    );

    const response = await getDashboard(request);
    expect(response.status).toBe(200);
    const payload = await response.json();

    expect(payload.success).toBe(true);
    expect(payload.data.dailyData.revenue).toBe(dailyRevenue.total_revenue);
    expect(payload.data.dailyData.patients).toBe(visits.length);
    expect(payload.data.revenueChartData).toHaveLength(revenueTrend.length);
    expect(payload.data.aiComment?.summary).toContain('順調');
    expect(supabase.rpc).toHaveBeenCalledWith('get_hourly_visit_pattern', {
      clinic_uuid: clinicId,
    });
    expect(payload.data.alerts).toBeDefined();
  });

  it('generates alert when revenue decreases significantly', async () => {
    const clinicId = '11111111-1111-4111-8111-111111111111';
    const todayRevenue = {
      total_revenue: 80000,
      insurance_revenue: 40000,
      private_revenue: 40000,
    };
    const yesterdayRevenue = {
      total_revenue: 150000,
      insurance_revenue: 75000,
      private_revenue: 75000,
    };
    const visits = [{ patient_id: 'p1' }, { patient_id: 'p2' }];
    const yesterdayVisits = [
      { patient_id: 'p1' },
      { patient_id: 'p2' },
      { patient_id: 'p3' },
    ];

    const today = toJstDateKey(new Date());
    const supabase = createDashboardSupabaseMock({
      clinicId,
      revenueTrend: [
        { revenue_date: addJSTCalendarDays(today, -1), ...yesterdayRevenue },
        { revenue_date: today, ...todayRevenue },
      ],
      visits,
      yesterdayVisits,
      aiComment: null,
      heatmap: [],
    });
    mockCreateAdminClient.mockReturnValue(supabase);

    ensureClinicAccessMock.mockResolvedValue({
      supabase,
      user: { id: 'user-1', email: 'manager@example.com', clinic_id: clinicId },
    });

    const request = new NextRequest(
      `http://localhost/api/dashboard?clinic_id=${clinicId}`
    );
    const response = await getDashboard(request);
    const payload = await response.json();

    expect(payload.success).toBe(true);
    expect(payload.data.alerts.length).toBeGreaterThan(0);
    expect(
      payload.data.alerts.some((alert: string) =>
        alert.includes('売上が前日比')
      )
    ).toBe(true);
  });

  it('returns patient analysis data with LTV and risk scores', async () => {
    const clinicId = '11111111-1111-4111-8111-111111111111';
    const patientSummary = [
      {
        clinic_id: clinicId,
        patient_id: 'patient-1',
        patient_name: '佐藤 花子',
        first_visit_date: '2025-07-01',
        visit_count: 6,
        total_revenue: 82000,
        average_revenue_per_visit: 13667,
        treatment_period_days: 87,
        last_visit_date: '2025-09-26',
        visit_category: '高度リピート',
      },
      {
        clinic_id: clinicId,
        patient_id: 'patient-2',
        patient_name: '鈴木 太郎',
        first_visit_date: '2025-09-01',
        visit_count: 2,
        total_revenue: 18000,
        average_revenue_per_visit: 9000,
        treatment_period_days: 24,
        last_visit_date: '2025-09-25',
        visit_category: '軽度リピート',
      },
    ];

    const supabase = createPatientsSupabaseMock({ patientSummary });

    ensureClinicAccessMock.mockResolvedValue({
      supabase,
      user: { id: 'user-1', email: 'manager@example.com', clinic_id: clinicId },
    });

    const request = new NextRequest(
      `http://localhost/api/patients?clinic_id=${clinicId}`
    );

    const response = await getPatients(request);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.success).toBe(true);
    expect(payload.data.totalPatients).toBe(2);
    expect(payload.data.ltvRanking[0].ltv).toBe(82000);
    expect(payload.data.riskScores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          patient_id: 'patient-1',
          riskScore: 95,
          category: 'high',
        }),
      ])
    );
    expect(auditLogMock).toHaveBeenCalled();
  });

  it('returns daily report summaries with monthly trends', async () => {
    const clinicId = '11111111-1111-4111-8111-111111111111';
    const reports = [
      {
        id: 'report-1',
        clinic_id: clinicId,
        report_date: '2025-09-27',
        total_patients: 35,
        new_patients: 5,
        total_revenue: '450000',
        insurance_revenue: '180000',
        private_revenue: '270000',
        staff: { name: '渋谷 太郎', role: 'manager' },
        created_at: '2025-09-27T22:05:00+09:00',
      },
      {
        id: 'report-2',
        clinic_id: clinicId,
        report_date: '2025-09-26',
        total_patients: 30,
        new_patients: 4,
        total_revenue: '380000',
        insurance_revenue: '150000',
        private_revenue: '230000',
        staff: { name: '渋谷 太郎', role: 'manager' },
        created_at: '2025-09-26T22:00:00+09:00',
      },
    ];

    const supabase = createDailyReportsSupabaseMock({ reports });

    ensureClinicAccessMock.mockResolvedValue({
      supabase,
      user: { id: 'user-1', email: 'manager@example.com', clinic_id: clinicId },
    });

    const request = new NextRequest(
      `http://localhost/api/daily-reports?clinic_id=${clinicId}`
    );

    const response = await getDailyReports(request);
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.success).toBe(true);
    expect(payload.data.reports).toHaveLength(2);
    expect(payload.data.summary.totalReports).toBe(2);
    expect(payload.data.monthlyTrends[0]).toMatchObject({ month: '2025-09' });
  });
});

function createDashboardSupabaseMock({
  clinicId,
  revenueTrend,
  visits,
  yesterdayVisits,
  aiComment,
  heatmap,
}: {
  clinicId: string;
  revenueTrend: Array<{
    revenue_date: string;
    total_revenue: number;
    insurance_revenue: number;
    private_revenue: number;
  }>;
  visits: Array<Record<string, unknown>>;
  yesterdayVisits?: Array<Record<string, unknown>>;
  aiComment: Record<string, unknown> | null;
  heatmap: Array<Record<string, unknown>>;
}) {
  // ダッシュボードはJST日付キーで照会する (read-model の getDashboardDateKeys)。
  // UTC日付で組むと JST 0時〜9時 (UTC 15時以降) にモックが空振りして落ちる
  const today = toJstDateKey(new Date());
  const yesterday = addJSTCalendarDays(today, -1);

  const supabase = {
    from: jest.fn((table: string) => {
      if (table === 'daily_revenue_summary') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn((field: string, value: string) => {
              expect([field, value]).toEqual(['clinic_id', clinicId]);
              return {
                gte: jest.fn((dateField: string, start: string) => {
                  expect(dateField).toBe('revenue_date');
                  return {
                    order: jest.fn(async () => ({
                      data: revenueTrend.filter(
                        row => row.revenue_date >= start
                      ),
                      error: null,
                    })),
                  };
                }),
              };
            }),
          })),
        };
      }

      if (table === 'daily_reports') {
        const reports = [
          { report_date: today, total_patients: visits.length },
          {
            report_date: yesterday,
            total_patients: yesterdayVisits?.length ?? 0,
          },
        ];
        return {
          select: jest.fn(() => ({
            eq: jest.fn((field: string, value: string) => {
              expect([field, value]).toEqual(['clinic_id', clinicId]);
              return {
                in: jest.fn(
                  async (dateField: string, dates: readonly string[]) => {
                    expect(dateField).toBe('report_date');
                    return {
                      data: reports.filter(row =>
                        dates.includes(row.report_date)
                      ),
                      error: null,
                    };
                  }
                ),
              };
            }),
          })),
        };
      }

      if (table === 'visits') {
        return {
          select: jest.fn(
            (
              _columns?: string,
              options?: { count?: string; head?: boolean }
            ) => ({
              eq: jest.fn(() => ({
                gte: jest.fn((_, gteValue: string) => ({
                  lt: jest.fn(async (_field: string, ltValue: string) => {
                    const rangeStart = gteValue.split('T')[0];
                    const rangeEnd = ltValue.split('T')[0];
                    const isYesterdayRange =
                      rangeStart === yesterday && rangeEnd === today;
                    const rows = isYesterdayRange
                      ? yesterdayVisits || []
                      : visits;

                    if (options?.count === 'exact' && options?.head === true) {
                      return {
                        count: rows.length,
                        data: null,
                        error: null,
                      };
                    }

                    return {
                      data: rows,
                      error: null,
                    };
                  }),
                })),
              })),
            })
          ),
        };
      }

      if (table === 'ai_comments') {
        const resolveSingle = jest.fn(async () => ({
          data: aiComment,
          error: aiComment ? null : { code: 'PGRST116' },
        }));
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              eq: jest.fn(() => ({
                single: resolveSingle,
                maybeSingle: resolveSingle,
              })),
            })),
          })),
        };
      }

      throw new Error(`Unexpected table: ${table}`);
    }),
    rpc: jest.fn(async (fnName: string) => {
      if (fnName === 'get_hourly_visit_pattern') {
        return { data: heatmap, error: null };
      }
      return { data: null, error: null };
    }),
  } as const;

  return supabase;
}

function createPatientsSupabaseMock({
  patientSummary,
}: {
  patientSummary: PatientVisitSummaryRow[];
}) {
  return {
    from: jest.fn((table: string) => {
      if (table === 'patient_visit_summary') {
        const query = {
          returns: jest.fn(async () => ({
            data: patientSummary,
            error: null,
          })),
        };
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => query),
          })),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    }),
  };
}

function createDailyReportsSupabaseMock({
  reports,
}: {
  reports: Array<Record<string, unknown>>;
}) {
  return {
    from: jest.fn((table: string) => {
      if (table === 'daily_reports') {
        return {
          select: jest.fn((selection: string) => {
            const data = selection.includes('.sum()')
              ? [
                  {
                    totalReports: reports.length,
                    totalPatients: reports.reduce(
                      (sum, row) => sum + Number(row.total_patients ?? 0),
                      0
                    ),
                    totalRevenue: reports.reduce(
                      (sum, row) => sum + Number(row.total_revenue ?? 0),
                      0
                    ),
                  },
                ]
              : reports;
            const result = Promise.resolve({ data, error: null });
            const query = {
              eq: jest.fn(() => query),
              gte: jest.fn(() => query),
              lte: jest.fn(() => query),
              returns: jest.fn(() => query),
              order: jest.fn(() => query),
              limit: jest.fn(async (limit: number) => ({
                data: data.slice(0, limit),
                error: null,
              })),
              range: jest.fn(async (from: number, to: number) => ({
                data: data.slice(from, to + 1),
                error: null,
              })),
              then: result.then.bind(result),
            };
            return query;
          }),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    }),
  };
}
