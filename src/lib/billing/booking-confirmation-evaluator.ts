import 'server-only';
import { z } from 'zod';
import type { SupabaseServerClient } from '@/lib/supabase';

export type ContractAuthority = 'os' | 'works';
export type BookingContractQuery = Readonly<{
  clinicId: string;
  asOf: string;
  policyVersion: string;
  ruleVersion: string;
}>;
/** An adapter returns the ID of an immutable, authority-verified ledger snapshot.
 * The Works adapter needs a verified clinic/location mapping before returning evidence. */
export interface BookingContractAuthority {
  authority: ContractAuthority;
  resolve(query: BookingContractQuery): Promise<{
    evidenceId: string;
    clinicId: string;
    authority: ContractAuthority;
  } | null>;
}
async function resolveEvidence(
  adapter: BookingContractAuthority | undefined,
  authority: ContractAuthority,
  query: BookingContractQuery
) {
  if (!adapter || adapter.authority !== authority) return undefined;
  try {
    const proof = await adapter.resolve(query);
    if (proof?.clinicId !== query.clinicId || proof.authority !== authority)
      return undefined;
    const id = z.string().uuid().safeParse(proof.evidenceId);
    return id.success ? id.data : undefined;
  } catch {
    return undefined;
  }
}

type BookingContractAuthorities = Partial<
  Record<ContractAuthority, BookingContractAuthority>
>;

async function getContractEvidence(
  client: SupabaseServerClient,
  clinicId: string,
  reservationId: string,
  confirmedAt: string,
  policyVersion: string,
  authorities: BookingContractAuthorities
) {
  if (!authorities.os && !authorities.works) return {};
  const policy = await client
    .from('booking_fee_policies')
    .select(
      'basis,contract_rule,tax_rule,cancellation_rule,no_show_rule,customer_rule'
    )
    .eq('version', policyVersion)
    .single();
  if (policy.error) throw policy.error;
  if (
    policy.data.basis !== 'first_confirmed' ||
    Object.values(policy.data).includes('undecided')
  )
    return {};
  const attribution = await client
    .from('reservation_acquisition_attributions')
    .select('source')
    .eq('clinic_id', clinicId)
    .eq('reservation_id', reservationId)
    .maybeSingle();
  if (attribution.error) throw attribution.error;
  if (attribution.data?.source !== 'priority') return {};
  const query = {
    clinicId,
    asOf: confirmedAt,
    policyVersion,
    ruleVersion: policy.data.contract_rule,
  };
  const [os, works] = await Promise.all([
    resolveEvidence(authorities.os, 'os', query),
    resolveEvidence(authorities.works, 'works', query),
  ]);
  return { ...(os ? { p_os: os } : {}), ...(works ? { p_works: works } : {}) };
}

/** Server-side worker entry point. Calling this routine never performs a payment.
 * The initial request ID is the durable confirmation event ID, shared by all retries. */
export async function evaluateBookingConfirmation(
  client: SupabaseServerClient,
  clinicId: string,
  reservationId: string,
  authorities: BookingContractAuthorities = {},
  policyVersion = 'pilot-undecided-v1'
) {
  const event = await client
    .from('booking_confirmation_events')
    .select('event_id,first_confirmed_at')
    .eq('clinic_id', clinicId)
    .eq('reservation_id', reservationId)
    .single();
  if (event.error) throw event.error;
  const readInitialId = async () => {
    const receipt = await client
      .from('booking_fee_evaluations')
      .select('id,policy_version')
      .eq('clinic_id', clinicId)
      .eq('reservation_id', reservationId)
      .eq('request_id', event.data.event_id)
      .maybeSingle();
    if (receipt.error) throw receipt.error;
    if (receipt.data && receipt.data.policy_version !== policyVersion) {
      throw new Error(
        'Changing the policy of an initial evaluation requires an audited correction.'
      );
    }
    return receipt.data?.id;
  };
  const existing = await readInitialId();
  if (existing) return existing;
  const evidence = await getContractEvidence(
    client,
    clinicId,
    reservationId,
    event.data.first_confirmed_at,
    policyVersion,
    authorities
  );
  const result = await client.rpc('evaluate_booking_fee_v1', {
    p_clinic: clinicId,
    p_reservation: reservationId,
    p_request: event.data.event_id,
    p_policy: policyVersion,
    ...evidence,
  });
  if (result.error?.code === 'YS002') {
    // A concurrent worker may have committed the same event with different evidence.
    const committed = await readInitialId();
    if (committed) return committed;
  }
  if (result.error) throw result.error;
  return result.data;
}
