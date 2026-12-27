import { NextRequest } from 'next/server';
import { GET } from '@/app/api/manager/rosters/candidates/route';
import type { Database } from '@/types/supabase';

const { createClient } = jest.requireActual<
  typeof import('@supabase/supabase-js')
>('@supabase/supabase-js');

const clinicId = '11111111-1111-4111-8111-111111111111';
const staffId = '22222222-2222-4222-8222-222222222222';
const times = {
  staff_id: staffId,
  start_time: '2026-06-01T00:00:00Z',
  end_time: '2026-06-01T02:00:00Z',
};
const reads: string[] = [];
let requestTypes: string[];
let shifts: 'empty' | 'overlap' | 'error';

const mockDb = createClient<Database>(
  'https://db.example.invalid',
  'test-key',
  {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async input => {
        const url = new URL(input instanceof Request ? input.url : input);
        reads.push(url.pathname);
        switch (url.pathname) {
          case '/rest/v1/resources':
            return Response.json([
              { id: staffId, clinic_id: clinicId, name: 'A', is_active: true },
            ]);
          case '/rest/v1/staff_clinic_memberships':
            return Response.json([]);
          case '/rest/v1/shift_requests':
            return Response.json(
              requestTypes.map(request_type => ({
                ...times,
                id: request_type,
                request_type,
                priority: 3,
              }))
            );
          case '/rest/v1/staff_shifts':
            if (shifts === 'error') {
              return Response.json({ message: 'denied' }, { status: 403 });
            }
            return Response.json(shifts === 'overlap' ? [times] : []);
          default:
            throw new Error('Unexpected roster query');
        }
      },
    },
  }
);

jest.mock('@/lib/api-helpers', () => ({
  processApiRequest: async () => ({
    success: true,
    auth: { id: 'manager' },
    permissions: { role: 'manager', clinic_scope_ids: [clinicId] },
  }),
  createSuccessResponse: (data: unknown) => Response.json({ data }),
  createErrorResponse: (error: string, status: number) =>
    Response.json({ error }, { status }),
  logError: jest.fn(),
}));
jest.mock('@/lib/auth/manager-scope', () => ({
  resolveManagerAssignedClinicsWithinScope: async () => [
    { clinic_id: clinicId },
  ],
}));
jest.mock('@/lib/supabase', () => ({ createAdminClient: () => mockDb }));

function loadCandidates(clinic = clinicId) {
  return GET(
    new NextRequest(
      `http://localhost/api/manager/rosters/candidates?clinic_id=${clinic}&date=2026-06-01`
    )
  );
}

describe('GET /api/manager/rosters/candidates', () => {
  beforeEach(() => {
    reads.length = 0;
    requestTypes = [];
    shifts = 'empty';
  });

  it.each([{ types: [] }, { types: ['day_off', 'unavailable'] }])(
    'skips shift reads when only $types are present',
    async ({ types }) => {
      requestTypes = types;
      const response = await loadCandidates();
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        data: { clinic_id: clinicId, candidates: [], blocked: [] },
      });
      expect(reads).toContain('/rest/v1/shift_requests');
      expect(
        reads.filter(path => path === '/rest/v1/staff_shifts')
      ).toHaveLength(0);
    }
  );

  it('checks preferred requests against existing shifts', async () => {
    requestTypes = ['preferred'];
    shifts = 'overlap';
    const response = await loadCandidates();
    expect(await response.json()).toMatchObject({
      data: { candidates: [], blocked: [{ staff_id: staffId }] },
    });
  });

  it('returns an available candidate after a successful check', async () => {
    requestTypes = ['available'];
    const response = await loadCandidates();
    expect(reads).toContain('/rest/v1/staff_shifts');
    expect(await response.json()).toMatchObject({
      data: { candidates: [{ staff_id: staffId }], blocked: [] },
    });
  });

  it('fails closed when the required shift check fails', async () => {
    requestTypes = ['available'];
    shifts = 'error';
    expect((await loadCandidates()).status).toBe(500);
  });

  it('rejects unassigned clinics before reading roster data', async () => {
    const response = await loadCandidates(
      '33333333-3333-4333-8333-333333333333'
    );
    expect(response.status).toBe(403);
    expect(reads).toEqual([]);
  });
});
