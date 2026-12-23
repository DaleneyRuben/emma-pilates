import { randomUUID } from "expo-crypto";

// One sale in the air per Client. It outlives the form, because reception may
// leave it after a lost reply and come back to charge again.
const unanswered = new Map<string, string>();

/**
 * The Idempotency-Key of the sale being charged to this Client, in cash or by
 * QR. It stays the same until the API says the sale is recorded: after a lost
 * reply only the key tells the API that the next tap is the same sale. A
 * refused sale stores nothing under its key, so keeping it then is harmless.
 */
export function deskSaleKey(clientId: string): string {
  const kept = unanswered.get(clientId);
  if (kept !== undefined) return kept;
  const key = randomUUID();
  unanswered.set(clientId, key);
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
