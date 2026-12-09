/**
 * POST /api/public/reservations route tests
 *
 * Tests the route handler directly, mocking scoped-admin for clinic context
 * and verifying HTTP response codes and bodies.
 *
 * @see docs/stabilization/plan-closed-mvp-refactoring-priority-v0.1.md (PR-06)
 */

const mockCreatePublicClinicContext = jest.fn();
const mockVerifyLineIdTokenForClinic = jest.fn();
const mockResolveOutreachAttribution = jest.fn();
const mockMarkOutreachRecipientBooked = jest.fn();
const mockCreateStaffAvailabilityReservation = jest.fn();
const ORIGINAL_TURNSTILE_SECRET_KEY = process.env.TURNSTILE_SECRET_KEY;
const ORIGINAL_TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const ORIGINAL_TURNSTILE_BYPASS = process.env.TURNSTILE_BYPASS_NON_PRODUCTION;
const ORIGINAL_SENTRY_DSN = process.env.SENTRY_DSN;

jest.mock('@/lib/billing/business-write', () => {
  const billing = jest.requireActual<
    typeof import('@/lib/billing/business-write')
  >('@/lib/billing/business-write');
  return {
    ...billing,
    ensureBusinessWriteAccess: jest.fn(billing.ensureBusinessWriteAccess),
  };
});

jest.mock('next/server', () => ({
  NextResponse: {
    json: (data: unknown, init?: ResponseInit) => ({
      status: init?.status ?? 200,
      json: async () => data,
    }),
  },
}));

jest.mock('@/lib/supabase/scoped-admin', () => ({
  createPublicClinicContext: (...args: unknown[]) =>
    mockCreatePublicClinicContext(...args),
  ClinicNotFoundError: class ClinicNotFoundError extends Error {
    constructor(msg = 'Clinic not found') {
      super(msg);
      this.name = 'ClinicNotFoundError';
    }
  },
  ClinicInactiveError: class ClinicInactiveError extends Error {
    constructor(msg = 'Clinic is not active') {
      super(msg);
      this.name = 'ClinicInactiveError';
    }
  },
}));

jest.mock('@/lib/line/id-token', () => ({
  verifyLineIdTokenForClinic: (...args: unknown[]) =>
    mockVerifyLineIdTokenForClinic(...args),
}));

jest.mock('@/lib/outreach', () => ({
  resolveOutreachAttribution: (...args: unknown[]) =>
    mockResolveOutreachAttribution(...args),
  markOutreachRecipientBooked: (...args: unknown[]) =>
    mockMarkOutreachRecipientBooked(...args),
}));

jest.mock('@/lib/crm-line/db', () => ({
  createCrmAdminClient: jest.fn(() => ({ source: 'crm-test-client' })),
}));

jest.mock('@/lib/services/staff-availability-service', () => {
  const actual = jest.requireActual<
    typeof import('@/lib/services/staff-availability-service')
  >('@/lib/services/staff-availability-service');
  return {
    ...actual,
    createStaffAvailabilityReservation: (...args: unknown[]) =>
      mockCreateStaffAvailabilityReservation(...args),
  };
});

jest.mock('@sentry/nextjs', () => ({
  captureException: jest.fn(),
}));

const VALID_CLINIC_ID = '00000000-0000-0000-0000-000000000101';
const VALID_MENU_ID = '00000000-0000-0000-0000-000000000201';
const VALID_RESOURCE_ID = '00000000-0000-0000-0000-000000000301';
const VALID_CUSTOMER_ID = '00000000-0000-0000-0000-000000000401';
const VALID_RESERVATION_ID = '00000000-0000-0000-0000-000000000501';
const VALID_CAMPAIGN_ID = '00000000-0000-4000-8000-000000000601';
const VALID_RECIPIENT_ID = '00000000-0000-4000-8000-000000000701';
const VALID_AVAILABILITY_EVENT_ID = '00000000-0000-4000-8000-000000000801';
const EMPTY_LIST = { data: [], error: null };
const NO_CONFLICT = { count: 0, error: null };

type MockQueryResult = {
  data: unknown;
  error: unknown;
};

type CustomerTableMock = {
  select: jest.Mock;
  insert: jest.Mock;
  update?: jest.Mock;
  delete?: jest.Mock;
};

type PublicReservationRouteRequest = {
  json: () => Promise<unknown>;
  headers: Headers;
};

type PublicReservationRouteResponse = {
  status: number;
  json: () => Promise<unknown>;
};

type InsertableTableMock = {
  insert: jest.Mock;
};

function isCustomerTableMock(value: unknown): value is CustomerTableMock {
  return (
    typeof value === 'object' &&
    value !== null &&
    'select' in value &&
    'insert' in value &&
    typeof value.select === 'function' &&
    typeof value.insert === 'function'
  );
}

function isInsertableTableMock(value: unknown): value is InsertableTableMock {
  return (
    typeof value === 'object' &&
    value !== null &&
    'insert' in value &&
    typeof value.insert === 'function'
  );
}

function findReservationInsertPayload(
  supabase: ReturnType<typeof buildMockSupabase>
) {
  for (const [index, result] of supabase.from.mock.results.entries()) {
    if (supabase.from.mock.calls[index]?.[0] !== 'reservations') {
      continue;
    }
    if (result.type !== 'return') {
      continue;
    }
    if (!isInsertableTableMock(result.value)) {
      continue;
    }
    if (result.value.insert.mock.calls.length === 0) {
      continue;
    }
    return result.value.insert.mock.calls[0][0];
  }
  return null;
}

function createThenableQuery(result: MockQueryResult) {
  const query = {
    eq: jest.fn(() => query),
    in: jest.fn(() => query),
    lt: jest.fn(() => query),
    gte: jest.fn(() => query),
    gt: jest.fn(() => query),
    neq: jest.fn(() => query),
    not: jest.fn(() => query),
    order: jest.fn(() => query),
    single: jest.fn(() => Promise.resolve(result)),
    then<TResult1 = MockQueryResult, TResult2 = never>(
      onfulfilled?:
        | ((value: MockQueryResult) => TResult1 | PromiseLike<TResult1>)
        | null,
      onrejected?:
        | ((reason: unknown) => TResult2 | PromiseLike<TResult2>)
        | null
    ): PromiseLike<TResult1 | TResult2> {
      return Promise.resolve(result).then(
        onfulfilled ?? undefined,
        onrejected ?? undefined
      );
    },
  };

  return query;
}

const buildRequest = (
  body: Record<string, unknown>,
  headers: HeadersInit = {}
): PublicReservationRouteRequest => ({
  json: async () => body,
  headers: new Headers(headers),
});

const buildValidBody = () => ({
  clinic_id: VALID_CLINIC_ID,
  customer_name: 'テスト患者',
  customer_phone: '09012345678',
  customer_email: 'patient@example.com',
  menu_id: VALID_MENU_ID,
  resource_id: VALID_RESOURCE_ID,
  start_time: '2026-07-10T10:00:00+09:00',
  channel: 'web' as const,
});

class SiteverifyTestResponse extends Response {
  constructor(
    private readonly payload: unknown,
    status = 200
  ) {
    super(null, {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  override async json(): Promise<unknown> {
    return this.payload;
  }
}

const buildSiteverifyResponse = (body: unknown, status = 200) =>
  new SiteverifyTestResponse(body, status);

/**
 * Build a mock supabase client whose `.from(table)` returns table-specific chains.
 */
function buildMockSupabase(overrides: Record<string, unknown> = {}) {
  const defaultTables: Record<string, unknown> = {
    clinic_settings: {
      select: jest.fn((columns: string) => {
        if (columns === 'category, settings') {
          return createThenableQuery({
            data: [
              {
                category: 'clinic_hours',
                settings: {
                  hoursByDay: {
                    friday: {
                      isOpen: true,
                      timeSlots: [{ start: '09:00', end: '19:00' }],
                    },
                  },
                  holidays: [],
                  specialClosures: [],
                },
              },
              {
                category: 'booking_calendar',
                settings: {
                  allowOnlineBooking: true,
                  slotMinutes: 30,
                  minAdvanceBookingHours: 0,
                  maxAdvanceBookingDays: 36500,
                },
              },
            ],
            error: null,
          });
        }

        const query = {
          eq: jest.fn(() => query),
          single: jest.fn().mockResolvedValue({
            data: {
              settings: { allowOnlineBooking: true },
            },
            error: null,
          }),
          maybeSingle: jest.fn().mockResolvedValue({
            data: null,
            error: null,
          }),
        };
        return query;
      }),
    },
    menus: {
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  single: jest.fn().mockResolvedValue({
                    data: {
                      id: VALID_MENU_ID,
                      name: '標準施術',
                      duration_minutes: 60,
                      price: 5000,
                    },
                    error: null,
                  }),
                }),
              }),
            }),
          }),
        }),
      }),
    },
    resources: {
      select: jest.fn((columns: string) => {
        if (columns.includes('display_order')) {
          return createThenableQuery({
            data: [
              {
                id: VALID_RESOURCE_ID,
                display_order: 1,
                created_at: '2026-01-01T00:00:00.000Z',
                nomination_fee: 0,
              },
            ],
            error: null,
          });
        }

        if (columns === 'name') {
          return {
            eq: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: { name: '山田先生' },
                  error: null,
                }),
              }),
            }),
          };
        }

        return {
          eq: jest.fn().mockReturnThis(),
          single: jest.fn().mockResolvedValue({
            data: { id: VALID_RESOURCE_ID },
            error: null,
          }),
        };
      }),
    },
    reservations_select: {
      eq: jest.fn().mockReturnThis(),
      in: jest.fn().mockReturnThis(),
      lt: jest.fn().mockReturnThis(),
      gte: jest.fn().mockReturnThis(),
      gt: jest.fn().mockReturnThis(),
      not: jest.fn().mockResolvedValue(NO_CONFLICT),
    },
    blocks: {
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                lt: jest.fn().mockReturnValue({
                  gt: jest.fn().mockResolvedValue(EMPTY_LIST),
                }),
              }),
            }),
          }),
        }),
      }),
    },
    customers: {
      select: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        maybeSingle: jest.fn().mockResolvedValue({
          data: null,
          error: null,
        }),
      }),
      insert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: { id: VALID_CUSTOMER_ID },
            error: null,
          }),
        }),
      }),
      update: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnThis(),
      }),
      delete: jest.fn().mockReturnValue({
        eq: jest.fn().mockReturnValue({
          eq: jest.fn().mockResolvedValue({ error: null }),
        }),
      }),
    },
    reservations_insert: {
      select: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: {
            id: VALID_RESERVATION_ID,
            start_time: '2026-07-10T01:00:00.000Z',
            end_time: '2026-07-10T02:00:00.000Z',
            status: 'unconfirmed',
            updated_at: '2026-07-05T00:00:00.000Z',
          },
          error: null,
        }),
      }),
    },
    reservation_notifications: {
      upsert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          maybeSingle: jest.fn().mockResolvedValue({
            data: { id: 'notification-001' },
            error: null,
          }),
        }),
      }),
      update: jest.fn().mockReturnValue({
        eq: jest.fn().mockResolvedValue({ error: null }),
      }),
    },
    email_outbox: {
      insert: jest.fn().mockReturnValue({
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: { id: 'outbox-001' },
            error: null,
          }),
        }),
      }),
    },
  };

  const tables = { ...defaultTables, ...overrides };

  return {
    from: jest.fn((table: string) => {
      if (table === 'reservations') {
        return {
          select: jest.fn().mockReturnValue(tables.reservations_select),
          insert: jest.fn().mockReturnValue(tables.reservations_insert),
        };
      }
      if (table === 'customers') {
        if (!isCustomerTableMock(tables.customers)) {
          throw new Error('Unexpected customers mock shape');
        }

        return {
          select: tables.customers.select,
          insert: tables.customers.insert,
          update: tables.customers.update,
          delete:
            tables.customers.delete ??
            jest.fn(() => createThenableQuery({ data: null, error: null })),
        };
      }
      if (table === 'reservation_notifications') {
        return tables.reservation_notifications;
      }
      if (table === 'email_outbox') {
        return tables.email_outbox;
      }
      const t = tables[table];
      if (!t) throw new Error(`Unexpected table access: ${table}`);
      return t;
    }),
  };
}

function setupClinicContext(supabase: unknown) {
  mockCreatePublicClinicContext.mockResolvedValue({
    client: supabase,
    clinicId: VALID_CLINIC_ID,
    clinic: { id: VALID_CLINIC_ID, name: 'テスト整骨院', is_active: true },
  });
}

describe('POST /api/public/reservations', () => {
  it('rejects a keyed retry on an instance with atomic booking disabled before a legacy write', async () => {
    const originalFlag = process.env.PUBLIC_BOOKING_ATOMIC_V1;
    process.env.PUBLIC_BOOKING_ATOMIC_V1 = 'false';
    const client = buildMockSupabase();
    setupClinicContext(client);
    try {
      const response = await POST(
        buildRequest(buildValidBody(), {
          'Idempotency-Key': 'synthetic-request-capability-123456789',
        })
      );
      expect(response.status).toBe(503);
      expect(client.from).not.toHaveBeenCalledWith('customers');
    } finally {
      restoreEnvValue('PUBLIC_BOOKING_ATOMIC_V1', originalFlag);
    }
  });
  it.each([false, true])(
    'explains suspended booking before creating a customer (dedicated LINE event: %s)',
    async dedicatedEvent => {
      const previous = process.env.PUBLIC_BOOKING_ATOMIC_V1;
      const originalSecret = process.env.PUBLIC_BOOKING_HMAC_SECRET;
      process.env.PUBLIC_BOOKING_ATOMIC_V1 = 'suspended';
      process.env.PUBLIC_BOOKING_HMAC_SECRET =
        'synthetic-booking-test-key-with-32-bytes';
      const client = buildMockSupabase();
      const rpc = jest.fn().mockResolvedValue({ data: null, error: null });
      setupClinicContext({ ...client, rpc });
      mockVerifyLineIdTokenForClinic.mockResolvedValue({
        ok: true,
        credentialGenerationId: VALID_CAMPAIGN_ID,
        lineUserId: 'subject',
        displayName: 'Synthetic',
      });
      try {
        const response = await POST(
          buildRequest({
            ...buildValidBody(),
            ...(dedicatedEvent
              ? {
                  line_id_token: 'synthetic',
                  availability_event_id: VALID_AVAILABILITY_EVENT_ID,
                }
              : {}),
          })
        );
        expect(response.status).toBe(503);
        expect(await response.json()).toMatchObject({
          code: 'BOOKING_SUSPENDED',
          error:
            '現在、新規予約の受付を一時停止しています。時間をおいて再度お試しください。',
        });
        expect(rpc.mock.calls.map(call => call[0])).toEqual(
          dedicatedEvent ? [] : ['get_public_booking_replay_v1']
        );
        expect(client.from).not.toHaveBeenCalledWith('customers');
        expect(mockCreateStaffAvailabilityReservation).not.toHaveBeenCalled();
      } finally {
        restoreEnvValue('PUBLIC_BOOKING_ATOMIC_V1', previous);
        restoreEnvValue('PUBLIC_BOOKING_HMAC_SECRET', originalSecret);
      }
    }
  );

  it('keeps unsigned source and plan declarations behind the OS billing gate', async () => {
    const billing = await import('@/lib/billing/business-write');
    const { AppError, ERROR_CODES } = await import('@/lib/error-handler');
    const guard = jest.mocked(billing.ensureBusinessWriteAccess);
    guard.mockRejectedValueOnce(
      new AppError(
        ERROR_CODES.SUBSCRIPTION_INACTIVE,
        'OS booking is unavailable',
        402
      )
    );
    const rpc = jest.fn();
    const client = { ...buildMockSupabase(), rpc };
    setupClinicContext(client);
    const response = await POST(
      buildRequest({ ...buildValidBody(), source: 'priority', plan: 'free' })
    );
    expect(response.status).toBe(402);
    expect(guard).toHaveBeenCalledWith({
      client,
      targetClinicId: VALID_CLINIC_ID,
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('admits only a signed, currently entitled booking and requires the original browser key', async () => {
    const { generateKeyPairSync, sign } = await import('node:crypto');
    const { publicKey, privateKey } = generateKeyPairSync('ed25519');
    const env = {
      YOI_BOOKING_ENABLED: 'true',
      PUBLIC_BOOKING_ATOMIC_V1: 'true',
      PUBLIC_BOOKING_HMAC_SECRET: 'a-synthetic-server-key-of-32-or-more-bytes',
      YOI_BOOKING_PUBLIC_KEYS: JSON.stringify({
        test: publicKey.export({ type: 'spki', format: 'pem' }).toString(),
      }),
    };
    const before = Object.keys(env).map(
      key => [key, process.env[key]] as const
    );
    Object.assign(process.env, env);
    try {
      const input = buildValidBody();
      const encode = (v: unknown) =>
        Buffer.from(JSON.stringify(v)).toString('base64url');
      const ts = Math.floor(Date.now() / 1000);
      const raw =
        encode({ alg: 'EdDSA', kid: 'test' }) +
        '.' +
        encode({
          iss: 'yoi-salon-mcp',
          aud: 'tiramisu-os-public-booking',
          v: 1,
          jti: 'synthetic-single-handoff',
          iat: ts,
          exp: ts + 900,
          cid: input.clinic_id,
          mid: input.menu_id,
          sid: input.resource_id,
          st: input.start_time,
          qd: 30,
          dp: 'restricted_catalog',
          qp: null,
          qn: null,
          srf: 'web',
          source: 'organic',
        });
      const body = {
        ...input,
        handoff_token:
          raw +
          '.' +
          sign(null, Buffer.from(raw), privateKey).toString('base64url'),
      };
      const headers = {
        'Idempotency-Key': 'a-synthetic-browser-operation-key-123456',
      };
      let eligible = true;
      const rpc = jest.fn((name: string) =>
        name === 'yoi_booking_access_v1'
          ? { data: eligible, error: null }
          : { data: { reservation_id: VALID_RESERVATION_ID }, error: null }
      );
      setupClinicContext({ ...buildMockSupabase(), rpc });
      expect((await POST(buildRequest(body, headers))).status).toBe(201);
      expect(rpc).toHaveBeenCalledWith(
        'get_yoi_booking_replay_v1',
        expect.objectContaining({ p_clinic: input.clinic_id })
      );
      expect((await POST(buildRequest(body))).status).toBe(400);
      expect(
        (await POST(buildRequest({ ...body, expected_price: 5000 }, headers)))
          .status
      ).toBe(403);
      expect(
        (await POST(buildRequest({ ...body, resource_id: 'any' }, headers)))
          .status
      ).toBe(403);
      eligible = false;
      expect((await POST(buildRequest(body, headers))).status).toBe(403);
      eligible = true;
      mockCreatePublicClinicContext.mockResolvedValueOnce({
        client: { ...buildMockSupabase(), rpc },
        clinicId: '00000000-0000-4000-8000-000000000999',
      });
      rpc.mockClear();
      expect((await POST(buildRequest(body, headers))).status).toBe(403);
      expect(rpc).not.toHaveBeenCalled();
    } finally {
      for (const [key, value] of before) restoreEnvValue(key, value);
    }
  });
  it('replays a committed operation before consuming a second CAPTCHA and binds it to verified LINE identity', async () => {
    const originalFlag = process.env.PUBLIC_BOOKING_ATOMIC_V1;
    const originalSecret = process.env.PUBLIC_BOOKING_HMAC_SECRET;
    process.env.PUBLIC_BOOKING_ATOMIC_V1 = 'true';
    process.env.PUBLIC_BOOKING_HMAC_SECRET =
      'synthetic-booking-test-key-with-32-bytes';
    const headers = {
      'Idempotency-Key': 'synthetic-request-capability-123456789',
    };
    let digest: string | undefined;
    const rpc = jest.fn((name: string, args: { p_digest: string }) => {
      expect(name).toBe('get_public_booking_replay_v1');
      digest ??= args.p_digest;
      return digest === args.p_digest
        ? { data: { reservation_id: VALID_RESERVATION_ID }, error: null }
        : { data: null, error: { code: 'YS002' } };
    });
    setupClinicContext({ ...buildMockSupabase(), rpc });
    try {
      const identity = {
        ok: true,
        credentialGenerationId: VALID_CAMPAIGN_ID,
        lineUserId: 'subject-a',
        displayName: 'Synthetic',
      };
      mockVerifyLineIdTokenForClinic.mockResolvedValue(identity);
      const body = { ...buildValidBody(), line_id_token: 'synthetic-a' };
      expect((await POST(buildRequest(body, headers))).status).toBe(201);
      expect(
        (
          await POST(
            buildRequest({ ...body, turnstile_token: 'fresh' }, headers)
          )
        ).status
      ).toBe(201);
      mockVerifyLineIdTokenForClinic.mockResolvedValue({
        ...identity,
        lineUserId: 'subject-b',
      });
      expect((await POST(buildRequest(body, headers))).status).toBe(409);
      expect((await POST(buildRequest(buildValidBody(), headers))).status).toBe(
        409
      );
      expect(rpc).toHaveBeenCalledTimes(4);
    } finally {
      restoreEnvValue('PUBLIC_BOOKING_ATOMIC_V1', originalFlag);
      restoreEnvValue('PUBLIC_BOOKING_HMAC_SECRET', originalSecret);
    }
  });
  let POST: (
    req: PublicReservationRouteRequest
  ) => Promise<PublicReservationRouteResponse>;

  beforeAll(() => {
    jest.useFakeTimers({
      now: new Date('2026-07-05T00:00:00.000Z'),
    });
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  beforeEach(async () => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    restoreEnvValue('TURNSTILE_SECRET_KEY', undefined);
    restoreEnvValue('NEXT_PUBLIC_TURNSTILE_SITE_KEY', undefined);
    process.env.TURNSTILE_BYPASS_NON_PRODUCTION = 'true';
    restoreEnvValue('SENTRY_DSN', ORIGINAL_SENTRY_DSN);
    mockVerifyLineIdTokenForClinic.mockResolvedValue({
      ok: false,
      reason: 'not_configured',
    });
    mockResolveOutreachAttribution.mockResolvedValue(null);
    mockMarkOutreachRecipientBooked.mockResolvedValue(undefined);
    mockCreateStaffAvailabilityReservation.mockResolvedValue({
      id: VALID_RESERVATION_ID,
      start_time: '2026-07-10T01:00:00.000Z',
      end_time: '2026-07-10T02:00:00.000Z',
      status: 'unconfirmed',
      updated_at: '2026-07-05T00:00:00.000Z',
    });
    // Dynamic import to pick up mocks
    jest.resetModules();
    const mod = await import('@/app/api/public/reservations/route');
    POST = mod.POST as (
      req: PublicReservationRouteRequest
    ) => Promise<PublicReservationRouteResponse>;
  });

  afterAll(() => {
    restoreEnvValue('TURNSTILE_SECRET_KEY', ORIGINAL_TURNSTILE_SECRET_KEY);
    restoreEnvValue(
      'NEXT_PUBLIC_TURNSTILE_SITE_KEY',
      ORIGINAL_TURNSTILE_SITE_KEY
    );
    restoreEnvValue(
      'TURNSTILE_BYPASS_NON_PRODUCTION',
      ORIGINAL_TURNSTILE_BYPASS
    );
    restoreEnvValue('SENTRY_DSN', ORIGINAL_SENTRY_DSN);
  });

  it('クリニックが見つからない場合は 404 を返す', async () => {
    const { ClinicNotFoundError } = await import('@/lib/supabase/scoped-admin');
    mockCreatePublicClinicContext.mockRejectedValue(new ClinicNotFoundError());

    const response = await POST(buildRequest(buildValidBody()));
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data).toEqual({ success: false, error: 'Clinic not found' });
  });

  it('クリニックが無効な場合は 403 を返す', async () => {
    const { ClinicInactiveError } = await import('@/lib/supabase/scoped-admin');
    mockCreatePublicClinicContext.mockRejectedValue(new ClinicInactiveError());

    const response = await POST(buildRequest(buildValidBody()));
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data).toEqual({
      success: false,
      error: 'Clinic is not accepting reservations',
    });
  });

  it('booking_calendar レコードが存在しない場合は 403 を返す', async () => {
    const supabase = buildMockSupabase({
      clinic_settings: {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: null,
                error: { code: 'PGRST116', message: 'No rows found' },
              }),
            }),
          }),
        }),
      },
    });
    setupClinicContext(supabase);

    const response = await POST(buildRequest(buildValidBody()));
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data).toEqual({
      success: false,
      error: 'Online booking is disabled for this clinic',
    });
  });

  it('allowOnlineBooking=false の場合は 403 を返す', async () => {
    const supabase = buildMockSupabase({
      clinic_settings: {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              single: jest.fn().mockResolvedValue({
                data: { settings: { allowOnlineBooking: false } },
                error: null,
              }),
            }),
          }),
        }),
      },
    });
    setupClinicContext(supabase);

    const response = await POST(buildRequest(buildValidBody()));
    const data = await response.json();

    expect(response.status).toBe(403);
    expect(data).toEqual({
      success: false,
      error: 'Online booking is disabled for this clinic',
    });
  });

  it('allowOnlineBooking=true の場合は予約作成フローを完了し 201 を返す', async () => {
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(buildRequest(buildValidBody()));
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data).toEqual({
      reservation_id: VALID_RESERVATION_ID,
      clinic_name: 'テスト整骨院',
      menu_name: '標準施術',
      start_time: '2026-07-10T01:00:00.000Z',
      end_time: '2026-07-10T02:00:00.000Z',
      status: 'unconfirmed',
      resource_id: VALID_RESOURCE_ID,
      is_staff_requested: true,
    });
  });

  it('campaign_idがrecipient照合済みの場合だけ予約へ帰着を記録する', async () => {
    mockResolveOutreachAttribution.mockResolvedValue({
      campaignId: VALID_CAMPAIGN_ID,
      recipientId: VALID_RECIPIENT_ID,
    });
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        campaign_id: VALID_CAMPAIGN_ID,
      })
    );
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(mockResolveOutreachAttribution).toHaveBeenCalledWith(
      expect.objectContaining({}),
      {
        clinicId: VALID_CLINIC_ID,
        campaignId: VALID_CAMPAIGN_ID,
        customerId: VALID_CUSTOMER_ID,
      }
    );
    expect(findReservationInsertPayload(supabase)).toEqual(
      expect.objectContaining({
        campaign_id: VALID_CAMPAIGN_ID,
      })
    );
    expect(mockMarkOutreachRecipientBooked).toHaveBeenCalledWith(
      expect.objectContaining({}),
      {
        clinicId: VALID_CLINIC_ID,
        campaignId: VALID_CAMPAIGN_ID,
        recipientId: VALID_RECIPIENT_ID,
        reservationId: VALID_RESERVATION_ID,
      }
    );
  });

  it('campaign_idがrecipient照合できない場合は予約へ記録しない', async () => {
    mockResolveOutreachAttribution.mockResolvedValue(null);
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        campaign_id: VALID_CAMPAIGN_ID,
      })
    );
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(findReservationInsertPayload(supabase)).toEqual(
      expect.objectContaining({
        campaign_id: null,
      })
    );
    expect(mockMarkOutreachRecipientBooked).not.toHaveBeenCalled();
  });

  it('Turnstile有効時はsiteverify成功後に予約作成を継続する', async () => {
    process.env.TURNSTILE_BYPASS_NON_PRODUCTION = 'false';
    process.env.TURNSTILE_SECRET_KEY = 'turnstile-secret';
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'turnstile-site-key';
    const fetchMock = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(buildSiteverifyResponse({ success: true }));
    jest.resetModules();
    const mod = await import('@/app/api/public/reservations/route');
    POST = mod.POST as (
      req: PublicReservationRouteRequest
    ) => Promise<PublicReservationRouteResponse>;
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest(
        {
          ...buildValidBody(),
          turnstile_token: 'turnstile-token-001',
        },
        { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' }
      )
    );
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const siteverifyCall = fetchMock.mock.calls[0];
    expect(siteverifyCall[0]).toBe(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify'
    );
    const requestBody = siteverifyCall[1]?.body;
    expect(requestBody).toBeInstanceOf(URLSearchParams);
    if (!(requestBody instanceof URLSearchParams)) {
      throw new Error('Expected Turnstile request body to be URLSearchParams');
    }
    expect(requestBody.get('secret')).toBe('turnstile-secret');
    expect(requestBody.get('response')).toBe('turnstile-token-001');
    expect(requestBody.get('remoteip')).toBe('203.0.113.10');
  });

  it('Turnstile有効時にトークン未送信なら400を返す', async () => {
    process.env.TURNSTILE_BYPASS_NON_PRODUCTION = 'false';
    process.env.TURNSTILE_SECRET_KEY = 'turnstile-secret';
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'turnstile-site-key';
    const fetchMock = jest.spyOn(global, 'fetch');
    jest.resetModules();
    const mod = await import('@/app/api/public/reservations/route');
    POST = mod.POST as (
      req: PublicReservationRouteRequest
    ) => Promise<PublicReservationRouteResponse>;
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(buildRequest(buildValidBody()));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data).toEqual({
      success: false,
      error: 'CAPTCHA verification failed',
      code: 'CAPTCHA_FAILED',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('Turnstile検証失敗時は400を返す', async () => {
    process.env.TURNSTILE_BYPASS_NON_PRODUCTION = 'false';
    process.env.TURNSTILE_SECRET_KEY = 'turnstile-secret';
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'turnstile-site-key';
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(
        buildSiteverifyResponse({ success: false, 'error-codes': [] })
      );
    jest.resetModules();
    const mod = await import('@/app/api/public/reservations/route');
    POST = mod.POST as (
      req: PublicReservationRouteRequest
    ) => Promise<PublicReservationRouteResponse>;
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        turnstile_token: 'turnstile-token-001',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data).toEqual({
      success: false,
      error: 'CAPTCHA verification failed',
      code: 'CAPTCHA_FAILED',
    });
  });

  it('Turnstile timeout時は503 CAPTCHA_UNAVAILABLEを返しSentryへ通知する', async () => {
    process.env.TURNSTILE_BYPASS_NON_PRODUCTION = 'false';
    process.env.TURNSTILE_SECRET_KEY = 'turnstile-secret';
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'turnstile-site-key';
    process.env.SENTRY_DSN = 'https://public@example.com/1';
    const abortError = new Error('aborted');
    abortError.name = 'AbortError';
    jest.spyOn(global, 'fetch').mockRejectedValue(abortError);
    jest.resetModules();
    const mod = await import('@/app/api/public/reservations/route');
    POST = mod.POST as (
      req: PublicReservationRouteRequest
    ) => Promise<PublicReservationRouteResponse>;
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        turnstile_token: 'turnstile-token-001',
      })
    );
    const data = await response.json();
    const { captureException } = await import('@sentry/nextjs');
    const captureExceptionMock = jest.mocked(captureException);

    expect(response.status).toBe(503);
    expect(data).toEqual({
      success: false,
      error:
        'スパム対策サービスを一時的に利用できません。時間をおいて再度お試しください。',
      code: 'CAPTCHA_UNAVAILABLE',
    });
    expect(captureExceptionMock).toHaveBeenCalledTimes(1);
    expect(captureExceptionMock.mock.calls[0]?.[0]).toBeInstanceOf(Error);
  });

  it('LINE IDトークン検証成功時はTurnstileを免除する', async () => {
    process.env.TURNSTILE_BYPASS_NON_PRODUCTION = 'false';
    process.env.TURNSTILE_SECRET_KEY = 'turnstile-secret';
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'turnstile-site-key';
    mockVerifyLineIdTokenForClinic.mockResolvedValue({
      ok: true,
      credentialGenerationId: '22222222-2222-4222-8222-222222222222',
      lineUserId: 'Uline-user-001',
      displayName: 'LINE 太郎',
      audience: '2000000001',
    });
    const fetchMock = jest.spyOn(global, 'fetch');
    jest.resetModules();
    const mod = await import('@/app/api/public/reservations/route');
    POST = mod.POST as (
      req: PublicReservationRouteRequest
    ) => Promise<PublicReservationRouteResponse>;
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        line_id_token: 'line-id-token-001',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(findReservationInsertPayload(supabase)).toEqual(
      expect.objectContaining({
        channel: 'line',
      })
    );
  });

  it('LINE IDトークン検証失敗かつTurnstile未送信なら400 CAPTCHA_FAILEDを返す', async () => {
    process.env.TURNSTILE_BYPASS_NON_PRODUCTION = 'false';
    process.env.TURNSTILE_SECRET_KEY = 'turnstile-secret';
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'turnstile-site-key';
    mockVerifyLineIdTokenForClinic.mockResolvedValue({
      ok: false,
      reason: 'aud_mismatch',
    });
    const fetchMock = jest.spyOn(global, 'fetch');
    jest.resetModules();
    const mod = await import('@/app/api/public/reservations/route');
    POST = mod.POST as (
      req: PublicReservationRouteRequest
    ) => Promise<PublicReservationRouteResponse>;
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        line_id_token: 'line-id-token-001',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data).toEqual({
      success: false,
      error: 'CAPTCHA verification failed',
      code: 'CAPTCHA_FAILED',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('availability_event_id付き予約は有効なLINE tokenがなければ401を返す', async () => {
    mockVerifyLineIdTokenForClinic.mockResolvedValue({
      ok: false,
      reason: 'aud_mismatch',
    });
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        availability_event_id: VALID_AVAILABILITY_EVENT_ID,
        line_id_token: 'invalid-line-token',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(401);
    expect(data).toEqual({
      success: false,
      error: '空き枠通知からの予約には有効なLINE認証が必要です',
    });
    expect(mockCreateStaffAvailabilityReservation).not.toHaveBeenCalled();
  });

  it('通知と異なる担当・開始日時は原子的予約RPCの競合として409を返す', async () => {
    mockVerifyLineIdTokenForClinic.mockResolvedValue({
      ok: true,
      credentialGenerationId: '22222222-2222-4222-8222-222222222222',
      lineUserId: 'Uline-user-001',
      displayName: 'LINE 太郎',
      audience: '2000000001',
    });
    const { StaffAvailabilityClaimConflictError } =
      await import('@/lib/services/staff-availability-service');
    mockCreateStaffAvailabilityReservation.mockRejectedValue(
      new StaffAvailabilityClaimConflictError()
    );
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        availability_event_id: VALID_AVAILABILITY_EVENT_ID,
        line_id_token: 'line-id-token-001',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(409);
    expect(data).toEqual({
      success: false,
      error:
        '通知された担当者・開始日時と一致しないか、空き枠は既に予約済みです',
    });
    expect(findReservationInsertPayload(supabase)).toBeNull();
  });

  it('LINE IDトークン検証失敗でもTurnstile成功時はweb予約として201を返す', async () => {
    process.env.TURNSTILE_BYPASS_NON_PRODUCTION = 'false';
    process.env.TURNSTILE_SECRET_KEY = 'turnstile-secret';
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY = 'turnstile-site-key';
    mockVerifyLineIdTokenForClinic.mockResolvedValue({
      ok: false,
      reason: 'aud_mismatch',
    });
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(buildSiteverifyResponse({ success: true }));
    jest.resetModules();
    const mod = await import('@/app/api/public/reservations/route');
    POST = mod.POST as (
      req: PublicReservationRouteRequest
    ) => Promise<PublicReservationRouteResponse>;
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        line_id_token: 'line-id-token-001',
        turnstile_token: 'turnstile-token-001',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(findReservationInsertPayload(supabase)).toEqual(
      expect.objectContaining({
        channel: 'web',
      })
    );
  });

  it('LINE IDトークン検証成功時は顧客にLINE IDを保存して予約を継続する', async () => {
    mockVerifyLineIdTokenForClinic.mockResolvedValue({
      ok: true,
      credentialGenerationId: '22222222-2222-4222-8222-222222222222',
      lineUserId: 'Uline-user-001',
      displayName: 'LINE 太郎',
      audience: '2000000001',
    });
    const customerInsert = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: { id: VALID_CUSTOMER_ID },
          error: null,
        }),
      }),
    });
    const supabase = buildMockSupabase({
      customers: {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockResolvedValue({
            data: null,
            error: null,
          }),
        }),
        insert: customerInsert,
      },
    });
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        line_id_token: 'id-token-001',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(mockVerifyLineIdTokenForClinic).toHaveBeenCalledWith(
      expect.objectContaining({
        clinicId: VALID_CLINIC_ID,
        idToken: 'id-token-001',
      })
    );
    expect(customerInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        line_user_id: 'Uline-user-001',
        line_display_name: 'LINE 太郎',
      })
    );
    expect(findReservationInsertPayload(supabase)).toEqual(
      expect.objectContaining({
        channel: 'line',
      })
    );
  });

  it('LINE IDトークン検証失敗時もWeb予約として継続する', async () => {
    mockVerifyLineIdTokenForClinic.mockResolvedValue({
      ok: false,
      reason: 'aud_mismatch',
    });
    const customerInsert = jest.fn().mockReturnValue({
      select: jest.fn().mockReturnValue({
        single: jest.fn().mockResolvedValue({
          data: { id: VALID_CUSTOMER_ID },
          error: null,
        }),
      }),
    });
    const supabase = buildMockSupabase({
      customers: {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockResolvedValue({
            data: null,
            error: null,
          }),
        }),
        insert: customerInsert,
      },
    });
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        line_id_token: 'id-token-001',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(customerInsert).toHaveBeenCalledWith(
      expect.not.objectContaining({
        line_user_id: expect.any(String),
      })
    );
    expect(findReservationInsertPayload(supabase)).toEqual(
      expect.objectContaining({
        channel: 'web',
      })
    );
  });

  it('resource_id=any の場合はスタッフを自動割当して 201 を返す', async () => {
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        resource_id: 'any',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data).toEqual({
      reservation_id: VALID_RESERVATION_ID,
      clinic_name: 'テスト整骨院',
      menu_name: '標準施術',
      start_time: '2026-07-10T01:00:00.000Z',
      end_time: '2026-07-10T02:00:00.000Z',
      status: 'unconfirmed',
      resource_id: VALID_RESOURCE_ID,
      is_staff_requested: false,
    });
  });

  it('重複予約がある場合は 409 を返す', async () => {
    const supabase = buildMockSupabase({
      reservations_select: {
        eq: jest.fn().mockReturnThis(),
        lt: jest.fn().mockReturnThis(),
        gt: jest.fn().mockReturnThis(),
        not: jest.fn().mockResolvedValue({
          count: 1,
          error: null,
        }),
      },
    });
    setupClinicContext(supabase);

    const response = await POST(buildRequest(buildValidBody()));
    const data = await response.json();

    expect(response.status).toBe(409);
    expect(data).toEqual({
      success: false,
      error: 'Requested time slot is not available',
    });
  });

  it('DB排他制約違反の場合は 409 を返す', async () => {
    const supabase = buildMockSupabase({
      reservations_insert: {
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: null,
            error: {
              code: '23P01',
              message:
                'conflicting key value violates exclusion constraint "reservations_no_overlap"',
            },
          }),
        }),
      },
    });
    setupClinicContext(supabase);

    const response = await POST(buildRequest(buildValidBody()));
    const data = await response.json();

    expect(response.status).toBe(409);
    expect(data).toEqual({
      success: false,
      error: 'Requested time slot is not available',
    });
  });

  it('バリデーションエラーの場合は 400 を返す', async () => {
    const response = await POST(buildRequest({ clinic_id: 'not-a-uuid' }));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error).toBe('Validation error');
  });

  it('電話番号がない場合は booking_form の必須検証で 400 を返す', async () => {
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);
    const body = buildValidBody();
    const { customer_phone: customerPhone, ...withoutPhone } = body;
    expect(customerPhone).toBe('09012345678');

    const response = await POST(buildRequest(withoutPhone));
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error).toBe('電話番号は必須です');
  });

  it('start_timeにtimezone offsetがない場合は 400 を返す', async () => {
    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        start_time: '2026-03-17T10:15',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data.success).toBe(false);
    expect(data.error).toBe('Validation error');
    expect(data.details.fieldErrors.start_time).toContain(
      'start_time must be ISO 8601 format with timezone offset'
    );
  });

  it('院設定のslotMinutes境界外の場合は 400 を返す', async () => {
    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        start_time: '2026-07-10T10:15:00+09:00',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data).toEqual({
      success: false,
      error: 'Requested time is outside the configured slot boundary',
    });
  });

  it('不正なJSONの場合は 400 を返す', async () => {
    const badRequest: PublicReservationRouteRequest = {
      json: async () => {
        throw new Error('Invalid JSON');
      },
    };

    const response = await POST(badRequest);
    const data = await response.json();

    expect(response.status).toBe(400);
    expect(data).toEqual({ success: false, error: 'Invalid JSON data' });
  });

  it('指名あり公開予約は検証済みメニュー価格＋担当者指名料をsnapshot保存しactual_priceは設定しない', async () => {
    const supabase = buildMockSupabase({
      resources: {
        select: jest.fn((columns: string) => {
          if (columns === 'name') {
            return {
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  maybeSingle: jest.fn().mockResolvedValue({
                    data: { name: '山田先生' },
                    error: null,
                  }),
                }),
              }),
            };
          }
          return {
            eq: jest.fn().mockReturnThis(),
            single: jest.fn().mockResolvedValue({
              data: { id: VALID_RESOURCE_ID, nomination_fee: 1500 },
              error: null,
            }),
          };
        }),
      },
    });
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        // クライアントからの改ざん金額は無視されること
        price: 100,
        staff_nomination_fee: 0,
        actual_price: 100,
      })
    );
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    const inserted = findReservationInsertPayload(supabase);
    expect(inserted).toEqual(
      expect.objectContaining({
        clinic_id: VALID_CLINIC_ID,
        menu_id: VALID_MENU_ID,
        staff_id: VALID_RESOURCE_ID,
        is_staff_requested: true,
        price: 6500,
        staff_nomination_fee: 1500,
      })
    );
    expect(inserted).not.toHaveProperty('actual_price');
  });

  it('指名なし(resource_id=any)は割当スタッフに指名料があってもprice=5000・staff_nomination_fee=0を保存する', async () => {
    const supabase = buildMockSupabase({
      resources: {
        select: jest.fn((columns: string) => {
          if (columns.includes('display_order')) {
            return createThenableQuery({
              data: [
                {
                  id: VALID_RESOURCE_ID,
                  display_order: 1,
                  created_at: '2026-01-01T00:00:00.000Z',
                  nomination_fee: 1500,
                },
              ],
              error: null,
            });
          }
          return {
            eq: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: { name: '山田先生' },
                  error: null,
                }),
              }),
            }),
          };
        }),
      },
    });
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        resource_id: 'any',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    const inserted = findReservationInsertPayload(supabase);
    expect(inserted).toEqual(
      expect.objectContaining({
        staff_id: VALID_RESOURCE_ID,
        is_staff_requested: false,
        price: 5000,
        staff_nomination_fee: 0,
      })
    );
    expect(inserted).not.toHaveProperty('actual_price');
  });

  it('自動割当初回が23P01競合した場合、再試行で最終割当スタッフ条件の料金snapshot(price=5000, staff_nomination_fee=0)を保存する', async () => {
    const secondResourceId = '00000000-0000-0000-0000-000000000302';
    let insertAttempt = 0;
    const insertCalls: unknown[] = [];

    const supabase = buildMockSupabase({
      resources: {
        select: jest.fn((columns: string) => {
          if (columns.includes('display_order')) {
            return createThenableQuery({
              data: [
                {
                  id: VALID_RESOURCE_ID,
                  display_order: 1,
                  created_at: '2026-01-01T00:00:00.000Z',
                  nomination_fee: 1500,
                },
                {
                  id: secondResourceId,
                  display_order: 2,
                  created_at: '2026-01-02T00:00:00.000Z',
                  nomination_fee: 2000,
                },
              ],
              error: null,
            });
          }
          return {
            eq: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: { name: '佐藤先生' },
                  error: null,
                }),
              }),
            }),
          };
        }),
      },
    });

    const baseFrom = supabase.from.getMockImplementation()!;
    supabase.from.mockImplementation((table: string) => {
      if (table === 'reservations') {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnThis(),
            in: jest.fn().mockReturnThis(),
            lt: jest.fn().mockReturnThis(),
            gte: jest.fn().mockReturnThis(),
            gt: jest.fn().mockReturnThis(),
            not: jest.fn().mockResolvedValue({
              data: [],
              count: 0,
              error: null,
            }),
          }),
          insert: jest.fn((payload: unknown) => {
            insertAttempt += 1;
            insertCalls.push(payload);
            return {
              select: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue(
                  insertAttempt === 1
                    ? {
                        data: null,
                        error: {
                          code: '23P01',
                          message:
                            'conflicting key value violates exclusion constraint "reservations_no_overlap"',
                        },
                      }
                    : {
                        data: {
                          id: VALID_RESERVATION_ID,
                          start_time: '2026-07-10T01:00:00.000Z',
                          end_time: '2026-07-10T02:00:00.000Z',
                          status: 'unconfirmed',
                          updated_at: '2026-07-05T00:00:00.000Z',
                        },
                        error: null,
                      }
                ),
              }),
            };
          }),
        };
      }
      return baseFrom(table);
    });
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        resource_id: 'any',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data.resource_id).toBe(secondResourceId);
    expect(insertCalls).toHaveLength(2);
    expect(insertCalls[1]).toEqual(
      expect.objectContaining({
        staff_id: secondResourceId,
        is_staff_requested: false,
        price: 5000,
        staff_nomination_fee: 0,
      })
    );
    expect(insertCalls[1]).not.toHaveProperty('actual_price');
    const customerTable = supabase.from.mock.results.find(
      (result, index) =>
        supabase.from.mock.calls[index]?.[0] === 'customers' &&
        result.type === 'return'
    )?.value;
    expect(
      isCustomerTableMock(customerTable)
        ? customerTable.delete?.mock.calls.length
        : 0
    ).toBe(0);
  });

  it('自動割当再試行がSlotConflictErrorで失敗した場合は新規顧客をrollbackし409を返す', async () => {
    const secondResourceId = '00000000-0000-0000-0000-000000000302';
    const customerDeleteEqClinic = jest.fn().mockResolvedValue({ error: null });
    const customerDeleteEqId = jest.fn().mockReturnValue({
      eq: customerDeleteEqClinic,
    });
    const customerDelete = jest.fn().mockReturnValue({
      eq: customerDeleteEqId,
    });

    const supabase = buildMockSupabase({
      resources: {
        select: jest.fn((columns: string) => {
          if (columns.includes('display_order')) {
            return createThenableQuery({
              data: [
                {
                  id: VALID_RESOURCE_ID,
                  display_order: 1,
                  created_at: '2026-01-01T00:00:00.000Z',
                  nomination_fee: 1000,
                },
                {
                  id: secondResourceId,
                  display_order: 2,
                  created_at: '2026-01-02T00:00:00.000Z',
                  nomination_fee: 2000,
                },
              ],
              error: null,
            });
          }
          return {
            eq: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: { name: '佐藤先生' },
                  error: null,
                }),
              }),
            }),
          };
        }),
      },
      customers: {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
        }),
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: VALID_CUSTOMER_ID },
              error: null,
            }),
          }),
        }),
        delete: customerDelete,
      },
      reservations_insert: {
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: null,
            error: {
              code: '23P01',
              message:
                'conflicting key value violates exclusion constraint "reservations_no_overlap"',
            },
          }),
        }),
      },
    });
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        resource_id: 'any',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(409);
    expect(data.success).toBe(false);
    expect(customerDelete).toHaveBeenCalledTimes(1);
    expect(customerDeleteEqId).toHaveBeenCalledWith('id', VALID_CUSTOMER_ID);
    expect(customerDeleteEqClinic).toHaveBeenCalledWith(
      'clinic_id',
      VALID_CLINIC_ID
    );
  });

  it('自動割当再試行がReservationCreateErrorで失敗した場合は新規顧客をrollbackし500を返す', async () => {
    const secondResourceId = '00000000-0000-0000-0000-000000000302';
    const customerDeleteEqClinic = jest.fn().mockResolvedValue({ error: null });
    const customerDeleteEqId = jest.fn().mockReturnValue({
      eq: customerDeleteEqClinic,
    });
    const customerDelete = jest.fn().mockReturnValue({
      eq: customerDeleteEqId,
    });
    let insertAttempt = 0;

    const supabase = buildMockSupabase({
      resources: {
        select: jest.fn((columns: string) => {
          if (columns.includes('display_order')) {
            return createThenableQuery({
              data: [
                {
                  id: VALID_RESOURCE_ID,
                  display_order: 1,
                  created_at: '2026-01-01T00:00:00.000Z',
                  nomination_fee: 1000,
                },
                {
                  id: secondResourceId,
                  display_order: 2,
                  created_at: '2026-01-02T00:00:00.000Z',
                  nomination_fee: 2000,
                },
              ],
              error: null,
            });
          }
          return {
            eq: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                maybeSingle: jest.fn().mockResolvedValue({
                  data: { name: '佐藤先生' },
                  error: null,
                }),
              }),
            }),
          };
        }),
      },
      customers: {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
        }),
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: VALID_CUSTOMER_ID },
              error: null,
            }),
          }),
        }),
        delete: customerDelete,
      },
    });
    const baseFrom = supabase.from.getMockImplementation()!;
    supabase.from.mockImplementation((table: string) => {
      if (table === 'reservations') {
        return {
          select: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnThis(),
            in: jest.fn().mockReturnThis(),
            lt: jest.fn().mockReturnThis(),
            gte: jest.fn().mockReturnThis(),
            gt: jest.fn().mockReturnThis(),
            not: jest.fn().mockResolvedValue({
              data: [],
              count: 0,
              error: null,
            }),
          }),
          insert: jest.fn(() => {
            insertAttempt += 1;
            return {
              select: jest.fn().mockReturnValue({
                single: jest.fn().mockResolvedValue(
                  insertAttempt === 1
                    ? {
                        data: null,
                        error: {
                          code: '23P01',
                          message:
                            'conflicting key value violates exclusion constraint',
                        },
                      }
                    : {
                        data: null,
                        error: { message: 'retry db insert failure' },
                      }
                ),
              }),
            };
          }),
        };
      }
      return baseFrom(table);
    });
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        resource_id: 'any',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(customerDelete).toHaveBeenCalledTimes(1);
    expect(customerDeleteEqId).toHaveBeenCalledWith('id', VALID_CUSTOMER_ID);
    expect(customerDeleteEqClinic).toHaveBeenCalledWith(
      'clinic_id',
      VALID_CLINIC_ID
    );
  });

  it('初回予約INSERTのReservationCreateError時に新規顧客をrollbackし500を返す', async () => {
    const customerDeleteEqClinic = jest.fn().mockResolvedValue({ error: null });
    const customerDeleteEqId = jest.fn().mockReturnValue({
      eq: customerDeleteEqClinic,
    });
    const customerDelete = jest.fn().mockReturnValue({
      eq: customerDeleteEqId,
    });

    const supabase = buildMockSupabase({
      customers: {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
        }),
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: VALID_CUSTOMER_ID },
              error: null,
            }),
          }),
        }),
        delete: customerDelete,
      },
      reservations_insert: {
        select: jest.fn().mockReturnValue({
          single: jest.fn().mockResolvedValue({
            data: null,
            error: { message: 'insert failed' },
          }),
        }),
      },
    });
    setupClinicContext(supabase);

    const response = await POST(buildRequest(buildValidBody()));
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(customerDelete).toHaveBeenCalledTimes(1);
    expect(customerDeleteEqId).toHaveBeenCalledWith('id', VALID_CUSTOMER_ID);
    expect(customerDeleteEqClinic).toHaveBeenCalledWith(
      'clinic_id',
      VALID_CLINIC_ID
    );
  });

  it('初回予約作成で想定外エラーが発生した場合も新規顧客をrollbackし500を返す', async () => {
    mockVerifyLineIdTokenForClinic.mockResolvedValue({
      ok: true,
      credentialGenerationId: '22222222-2222-4222-8222-222222222222',
      lineUserId: 'Uline-user-001',
      displayName: 'LINE 太郎',
      audience: '2000000001',
    });
    mockCreateStaffAvailabilityReservation.mockRejectedValue(
      new Error('unexpected rpc timeout')
    );

    const customerDeleteEqClinic = jest.fn().mockResolvedValue({ error: null });
    const customerDeleteEqId = jest.fn().mockReturnValue({
      eq: customerDeleteEqClinic,
    });
    const customerDelete = jest.fn().mockReturnValue({
      eq: customerDeleteEqId,
    });

    const supabase = buildMockSupabase({
      customers: {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
        }),
        insert: jest.fn().mockReturnValue({
          select: jest.fn().mockReturnValue({
            single: jest.fn().mockResolvedValue({
              data: { id: VALID_CUSTOMER_ID },
              error: null,
            }),
          }),
        }),
        delete: customerDelete,
      },
    });
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        availability_event_id: VALID_AVAILABILITY_EVENT_ID,
        line_id_token: 'line-id-token-001',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.success).toBe(false);
    expect(customerDelete).toHaveBeenCalledTimes(1);
    expect(customerDeleteEqId).toHaveBeenCalledWith('id', VALID_CUSTOMER_ID);
    expect(customerDeleteEqClinic).toHaveBeenCalledWith(
      'clinic_id',
      VALID_CLINIC_ID
    );
  });

  it('availability_event_id付き有効LINE予約は原子的claim RPCへ委譲し201を返す', async () => {
    mockVerifyLineIdTokenForClinic.mockResolvedValue({
      ok: true,
      credentialGenerationId: '22222222-2222-4222-8222-222222222222',
      lineUserId: 'Uline-user-001',
      displayName: 'LINE 太郎',
      audience: '2000000001',
    });
    mockCreateStaffAvailabilityReservation.mockResolvedValue({
      id: VALID_RESERVATION_ID,
      start_time: '2026-07-10T01:00:00.000Z',
      end_time: '2026-07-10T02:00:00.000Z',
      status: 'unconfirmed',
      updated_at: '2026-07-05T00:00:00.000Z',
    });

    const supabase = buildMockSupabase();
    setupClinicContext(supabase);

    const response = await POST(
      buildRequest({
        ...buildValidBody(),
        availability_event_id: VALID_AVAILABILITY_EVENT_ID,
        line_id_token: 'line-id-token-001',
      })
    );
    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.data.reservation_id).toBe(VALID_RESERVATION_ID);
    expect(mockCreateStaffAvailabilityReservation).toHaveBeenCalledWith(
      { source: 'crm-test-client' },
      {
        clinicId: VALID_CLINIC_ID,
        eventId: VALID_AVAILABILITY_EVENT_ID,
        customerId: VALID_CUSTOMER_ID,
        lineUserId: 'Uline-user-001',
        menuId: VALID_MENU_ID,
        staffId: VALID_RESOURCE_ID,
        startTime: '2026-07-10T01:00:00.000Z',
        endTime: '2026-07-10T02:00:00.000Z',
        notes: null,
        intakeResponses: [],
        campaignId: null,
      }
    );
    expect(findReservationInsertPayload(supabase)).toBeNull();
  });

  it('メニュー料金が未設定(null)の場合は無料とみなさず404で拒否し顧客を作成しない', async () => {
    const customerInsert = jest.fn();
    const supabase = buildMockSupabase({
      menus: {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnValue({
            eq: jest.fn().mockReturnValue({
              eq: jest.fn().mockReturnValue({
                eq: jest.fn().mockReturnValue({
                  eq: jest.fn().mockReturnValue({
                    single: jest.fn().mockResolvedValue({
                      data: {
                        id: VALID_MENU_ID,
                        name: '料金未設定メニュー',
                        duration_minutes: 60,
                        price: null,
                      },
                      error: null,
                    }),
                  }),
                }),
              }),
            }),
          }),
        }),
      },
      customers: {
        select: jest.fn().mockReturnValue({
          eq: jest.fn().mockReturnThis(),
          limit: jest.fn().mockReturnThis(),
          maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
        }),
        insert: customerInsert,
      },
    });
    setupClinicContext(supabase);

    const response = await POST(buildRequest(buildValidBody()));
    const data = await response.json();

    expect(response.status).toBe(404);
    expect(data.success).toBe(false);
    expect(customerInsert).not.toHaveBeenCalled();
  });
});

function restoreEnvValue(name: string, value: string | undefined): void {
  if (value === undefined) {
    delete process.env[name];
    return;
  }
  process.env[name] = value;
}
