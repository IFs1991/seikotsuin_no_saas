import {
  evaluateBookingConfirmation,
  type BookingContractAuthority,
} from '@/lib/billing/booking-confirmation-evaluator';
import type { Database } from '@/types/supabase';

const { createClient } = jest.requireActual<
  typeof import('@supabase/supabase-js')
>('@supabase/supabase-js');
const clinicId = 'f2020000-0000-4000-8000-000000000001';
const reservationId = 'f2020000-0000-4000-8000-000000000002';
const eventId = 'f2020000-0000-4000-8000-000000000003';
const receiptId = 'f2020000-0000-4000-8000-000000000004';
const evidenceId = 'f2020000-0000-4000-8000-000000000005';
const confirmedAt = '2026-12-14T01:00:00+00:00';
const decidedPolicy = {
  basis: 'first_confirmed',
  tax_rule: 'fixture-v1',
  cancellation_rule: 'fixture-v1',
  no_show_rule: 'fixture-v1',
  customer_rule: 'fixture-v1',
  contract_rule: 'fixture-v1',
};

function json(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function setup(
  options: {
    policy?: typeof decidedPolicy;
    source?: string | null;
    existing?: boolean;
    existingPolicy?: string;
    concurrentWinner?: boolean;
    rpcError?: string;
    missingEvent?: boolean;
  } = {}
) {
  const requests: Request[] = [];
  let evaluated = options.existing ?? false;
  const client = createClient<Database>(
    'https://example.test',
    'synthetic-key',
    {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: async (input, init) => {
          const request = new Request(input, init);
          const { pathname } = new URL(request.url);
          requests.push(request);
          switch (pathname) {
            case '/rest/v1/booking_confirmation_events':
              return options.missingEvent
                ? json(
                    { code: 'PGRST116', message: 'No scoped confirmation' },
                    406
                  )
                : json({ event_id: eventId, first_confirmed_at: confirmedAt });
            case '/rest/v1/booking_fee_evaluations':
              return json(
                evaluated
                  ? [
                      {
                        id: receiptId,
                        policy_version:
                          options.existingPolicy ?? 'pilot-undecided-v1',
                      },
                    ]
                  : []
              );
            case '/rest/v1/booking_fee_policies':
              return json(options.policy ?? decidedPolicy);
            case '/rest/v1/reservation_acquisition_attributions':
              return json(
                options.source === null
                  ? []
                  : [{ source: options.source ?? 'priority' }]
              );
            case '/rest/v1/rpc/evaluate_booking_fee_v1':
              evaluated = options.concurrentWinner ?? !options.rpcError;
              return options.rpcError
                ? json(
                    { code: options.rpcError, message: 'Evaluation failed' },
                    409
                  )
                : json(receiptId);
            default:
              return json({ code: 'UNEXPECTED', message: pathname }, 500);
          }
        },
      },
    }
  );
  const resolve = jest.fn<
    ReturnType<BookingContractAuthority['resolve']>,
    Parameters<BookingContractAuthority['resolve']>
  >();
  resolve.mockResolvedValue({ evidenceId, clinicId, authority: 'works' });
  const authorities = { works: { authority: 'works' as const, resolve } };
  return { client, requests, resolve, authorities };
}

function rpcRequests(requests: Request[]) {
  return requests.filter(r =>
    new URL(r.url).pathname.endsWith('/rpc/evaluate_booking_fee_v1')
  );
}

describe('initial booking fee dry-run', () => {
  it.each([
    'basis',
    'contract_rule',
    'tax_rule',
    'customer_rule',
    'cancellation_rule',
    'no_show_rule',
  ])('does not contact contract providers when %s is undecided', async key => {
    const { client, requests, resolve, authorities } = setup({
      policy: { ...decidedPolicy, [key]: 'undecided' },
    });
    await expect(
      evaluateBookingConfirmation(client, clinicId, reservationId, authorities)
    ).resolves.toBe(receiptId);
    expect(resolve).not.toHaveBeenCalled();
    expect(await rpcRequests(requests)[0].json()).toEqual({
      p_clinic: clinicId,
      p_reservation: reservationId,
      p_request: eventId,
      p_policy: 'pilot-undecided-v1',
    });
  });

  it.each(['organic', null])(
    'does not request contract information for %s attribution',
    async source => {
      const { client, resolve, authorities } = setup({ source });
      await evaluateBookingConfirmation(
        client,
        clinicId,
        reservationId,
        authorities,
        'fixture'
      );
      expect(resolve).not.toHaveBeenCalled();
    }
  );

  it('resolves a verified priority contract at first confirmation and submits only its evidence ID', async () => {
    const { client, requests, resolve, authorities } = setup();
    await evaluateBookingConfirmation(
      client,
      clinicId,
      reservationId,
      authorities,
      'fixture'
    );
    expect(resolve).toHaveBeenCalledWith({
      clinicId,
      asOf: confirmedAt,
      policyVersion: 'fixture',
      ruleVersion: 'fixture-v1',
    });
    const posts = requests.filter(r => r.method === 'POST');
    expect(posts).toEqual(rpcRequests(requests));
    expect(posts).toHaveLength(1);
    expect(await posts[0].json()).toEqual({
      p_clinic: clinicId,
      p_reservation: reservationId,
      p_request: eventId,
      p_policy: 'fixture',
      p_works: evidenceId,
    });
    const scopedRequests = requests.filter(r =>
      [
        '/booking_confirmation_events',
        '/reservation_acquisition_attributions',
        '/booking_fee_evaluations',
      ].some(s => new URL(r.url).pathname.endsWith(s))
    );
    expect(scopedRequests).toHaveLength(3);
    for (const request of scopedRequests) {
      const params = new URL(request.url).searchParams;
      expect(params.get('clinic_id')).toBe('eq.' + clinicId);
      expect(params.get('reservation_id')).toBe('eq.' + reservationId);
    }
  });

  it.each(['failure', 'wrong clinic', 'wrong authority', 'bad ID'])(
    'omits unavailable or mismatched proof (%s)',
    async fault => {
      const { client, requests, resolve, authorities } = setup();
      if (fault === 'failure')
        resolve.mockRejectedValueOnce(new Error('Offline'));
      else
        resolve.mockResolvedValueOnce({
          evidenceId: fault === 'bad ID' ? 'a plan name' : evidenceId,
          clinicId: fault === 'wrong clinic' ? eventId : clinicId,
          authority: fault === 'wrong authority' ? 'os' : 'works',
        });
      await expect(
        evaluateBookingConfirmation(
          client,
          clinicId,
          reservationId,
          authorities,
          'fixture'
        )
      ).resolves.toBe(receiptId);
      expect(resolve).toHaveBeenCalledTimes(1);
      expect(await rpcRequests(requests)[0].json()).not.toHaveProperty(
        'p_works'
      );
    }
  );

  it('returns the winning initial evaluation after concurrent workers receive different evidence', async () => {
    const { client, requests, authorities } = setup({
      rpcError: 'YS002',
      concurrentWinner: true,
      existingPolicy: 'fixture',
    });
    await expect(
      evaluateBookingConfirmation(
        client,
        clinicId,
        reservationId,
        authorities,
        'fixture'
      )
    ).resolves.toBe(receiptId);
    expect(rpcRequests(requests)).toHaveLength(1);
  });

  it('preserves the conflict when no initial evaluation committed', async () => {
    const { client } = setup({ rpcError: 'YS002' });
    await expect(
      evaluateBookingConfirmation(client, clinicId, reservationId)
    ).rejects.toMatchObject({ code: 'YS002' });
  });

  it('replays the initial result without looking up a newer contract', async () => {
    const { client, requests, resolve, authorities } = setup({
      existing: true,
    });
    await expect(
      evaluateBookingConfirmation(client, clinicId, reservationId, authorities)
    ).resolves.toBe(receiptId);
    expect(resolve).not.toHaveBeenCalled();
    expect(rpcRequests(requests)).toHaveLength(0);
  });

  it.each([true, false])(
    'requires a correction if a different policy already won (existing=%s)',
    async existing => {
      const { client, requests } = setup({
        existing,
        existingPolicy: 'different-policy',
        rpcError: 'YS002',
        concurrentWinner: true,
      });
      await expect(
        evaluateBookingConfirmation(client, clinicId, reservationId)
      ).rejects.toThrow(/correction/i);
      expect(rpcRequests(requests)).toHaveLength(existing ? 0 : 1);
    }
  );

  it('stops before external lookup and evaluation for an unknown clinic or event', async () => {
    const { client, requests, resolve, authorities } = setup({
      missingEvent: true,
    });
    await expect(
      evaluateBookingConfirmation(client, clinicId, reservationId, authorities)
    ).rejects.toMatchObject({ code: 'PGRST116' });
    expect(resolve).not.toHaveBeenCalled();
    expect(rpcRequests(requests)).toHaveLength(0);
  });
});
