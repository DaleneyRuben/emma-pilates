import { FounderMembershipStatus } from '../../generated/prisma/client';
import { founderDiscount } from './founder-membership';
import type { Buyer } from './lock-buyer';
import { PaymentRuleError } from './payment-errors';

export type PriceChangeReason =
  /** The last place with the discount went to someone else. */
  | 'founder_places_gone'
  /** The chosen Start Date, or a gap, costs her the discount. */
  | 'founder_gap'
  /** Anything else, such as an Administrator's new Plan price. */
  | 'price_updated';

type PricedSale = {
  /** What the app showed; an older build sends none and is charged as ever. */
  expected: number | undefined;
  plan: { priceCentavos: number; classAllowance: number };
  priced: { amountDueCentavos: number; discountCentavos: number };
  buyer: Pick<Buyer, 'heldFounder' | 'earlierPlanPayment'>;
  discountPercent: number;
};

const reasonOf = (sale: PricedSale): PriceChangeReason => {
  const discounted = founderDiscount({
    ...sale.plan,
    percent: sale.discountPercent,
  }).amountDueCentavos;
  const lostDiscount =
    sale.priced.discountCentavos === 0 && sale.expected === discounted;
  if (!lostDiscount) return 'price_updated';
  const held = sale.buyer.heldFounder?.status;
  if (
    held === FounderMembershipStatus.ACTIVE ||
    held === FounderMembershipStatus.LOST
  ) {
    return 'founder_gap';
  }
  return sale.buyer.earlierPlanPayment
    ? 'price_updated'
    : 'founder_places_gone';
};

/**
 * Refuses a sale whose amount is not the one she saw. It runs inside the sale
 * transaction, so refusing leaves nothing behind and the Idempotency Key stays
 * free for the same attempt at the new amount. `lowerIsFine` is for her own
 * app, which shows the amount again before she transfers; at the desk
 * reception has already said one aloud.
 */
export const assertExpectedAmount = (
  sale: PricedSale & { lowerIsFine: boolean },
): void => {
  const { expected, priced } = sale;
  if (expected === undefined || expected === priced.amountDueCentavos) return;
  if (sale.lowerIsFine && priced.amountDueCentavos < expected) return;
  throw new PaymentRuleError('price_changed', 'The price is another one now', {
    amountDueCentavos: priced.amountDueCentavos,
    listPriceCentavos: sale.plan.priceCentavos,
    reason: reasonOf(sale),
  });
};
