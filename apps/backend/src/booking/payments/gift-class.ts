import { isSingleClass } from './founder-membership';

export type GiftPayment = {
  method: 'transfer' | 'cash' | 'credit_only' | 'courtesy';
  hidden: boolean;
  priceCentavos: number;
  classAllowance: number;
};

export type GiftClassDecision = {
  classes: 1;
  reason: 'gift_new_client';
};

// A first Plan is one a Client paid for and the catalog shows. A single class
// is no Plan here, as in the founder's 15 % (owner 2026-12-24). Courtesy
// Access (method courtesy, Bs 0) and any hidden Plan — a tester grant, a store
// review, a guest pass — are never one either: they neither receive nor
// consume the gift.
const isPlanPayment = (payment: GiftPayment): boolean =>
  payment.method !== 'courtesy' &&
  !payment.hidden &&
  payment.priceCentavos > 0 &&
  !isSingleClass(payment.classAllowance);

// BKM-010 reads the Founder Membership here. Until that row exists, no Client
// is a founder; a caller that already knows the flag passes it through.
export const isFounder = (client: { founder: boolean }): boolean =>
  client.founder;

// BKM-008, decisions §5.2: +1 on the first Plan a Client buys in her life,
// once, and never for a founder. `founder` is false until BKM-010 makes the
// Founder Membership real; the decision already honours it.
export const decideGiftClass = (input: {
  founder: boolean;
  earlierPlan: boolean;
  payment: GiftPayment;
}): GiftClassDecision | null => {
  if (input.founder || input.earlierPlan) return null;
  if (!isPlanPayment(input.payment)) return null;
  return { classes: 1, reason: 'gift_new_client' };
};
