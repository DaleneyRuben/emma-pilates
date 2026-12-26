import {
  type ClientOverviewDto,
  getGetAssistantClientOverviewQueryKey,
} from "@pilates/api-contracts";
import type { QueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";

// One sale in the air per Client. It outlives the form, because reception may
// leave it after a lost reply and come back to charge again.
const unanswered = new Map<string, { key: string; standing: string }>();

/**
 * What her file said when the form opened: her plan, her next plan and her
 * payment in review. A sale that was recorded changes it.
 */
export function saleStanding(queryClient: QueryClient, clientId: string): string {
  const file = queryClient.getQueryData<{ data?: Partial<ClientOverviewDto> }>(
    getGetAssistantClientOverviewQueryKey(clientId),
  )?.data;
  return JSON.stringify([
    file?.subscription?.subscription?.id ?? null,
    file?.subscription?.nextSubscription?.id ?? null,
    file?.pendingPayment?.submittedAt ?? null,
  ]);
}

/**
 * The Idempotency-Key of the sale being charged to this Client, in cash or by
 * QR. It stays the same until there is a definite answer: the API says the
 * sale is recorded, or her file shows it when reception opens the form again.
 * After a lost reply only the key tells the API that the next tap is the same
 * sale. A refused sale stores nothing under its key, so keeping it is harmless.
 */
export function deskSaleKey(clientId: string, standing: string): string {
  const kept = unanswered.get(clientId);
  if (kept?.standing === standing) return kept.key;
  const key = randomUUID();
  unanswered.set(clientId, { key, standing });
  return key;
}

/** The API holds the sale: the Client's next one is a new sale. */
export function deskSaleRecorded(clientId: string): void {
  unanswered.delete(clientId);
}

/** For specs, which share this module between cases. */
export function forgetDeskSaleKeys(): void {
  unanswered.clear();
}
