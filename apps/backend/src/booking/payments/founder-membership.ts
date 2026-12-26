// booking ADR-0008: 15 % off every Plan except the single class, for the
// first 40 Clients, lost for good after a gap of more than the allowed days.

import { nextPlanStartWindowDays } from './early-renewal';

import {
  addOpenDays,
  noClosedDays,
  type ClosedDays,
} from '../studio-closures/closed-days';

export const singleClassAllowance = 1;

/** Out of the founder's discount, and neither brings nor uses up the gift. */
export const isSingleClass = (classAllowance: number): boolean =>
  classAllowance <= singleClassAllowance;

export type FounderRules = {
  founderPlaces: number;
  founderDiscountPercent: number;
  founderGapDays: number;
  /** Days the studio closed and gave back: they never count in her gap. */
  closedDays?: ClosedDays;
};

export type FounderStatus = 'active' | 'lost';

export type FounderMembershipFlag = { status: FounderStatus } | null;

// The seam BKM-008 calls. A lost membership is not a founder.
export const isFounder = (membership: FounderMembershipFlag): boolean =>
  membership?.status === 'active';

const centavosPerBoliviano = 100;

// The studio charges whole bolivianos (FIX-025, owner 2026-11-02): the
// discounted price is rounded to the nearest boliviano, ,50 up, and the
// discount is the rest of the list price. Computed once and stored on the
// Payment, so the quote, the QR amount, and the cash close agree.
export const founderDiscount = (input: {
  classAllowance: number;
  priceCentavos: number;
  percent: number;
}): { discountCentavos: number; amountDueCentavos: number } => {
  if (isSingleClass(input.classAllowance)) {
    return { discountCentavos: 0, amountDueCentavos: input.priceCentavos };
  }
  const amountDueCentavos =
    Math.round(
      (input.priceCentavos * (100 - input.percent)) /
        (100 * centavosPerBoliviano),
    ) * centavosPerBoliviano;
  return {
    discountCentavos: input.priceCentavos - amountDueCentavos,
    amountDueCentavos,
  };
};

export type HeldFounderPlace = 'active' | 'reserved' | 'lost' | 'none';

// One answer for the quote and the sale, so what a Client sees is what she
// pays. A held place keeps the price on every Plan, from the first one on; a
// lost one never comes back; a Client who already bought a real Plan without
// a place cannot take one later. Only a first Plan needs a free place.
export const founderPriceFrom = (input: {
  held: HeldFounderPlace;
  earlierPlanPayment: boolean;
}): 'founder' | 'list' | 'needs-place' => {
  if (input.held === 'active') return 'founder';
  if (input.held === 'lost') return 'list';
  if (input.earlierPlanPayment) return 'list';
  return input.held === 'reserved' ? 'founder' : 'needs-place';
};

export const decideFounderPlace = (input: {
  places: number;
  assigned: number;
  nextNumber: number;
  alreadyHeld: boolean;
  courtesy: boolean;
}): { assign: false } | { assign: true; number: number } => {
  if (input.courtesy || input.alreadyHeld || input.assigned >= input.places) {
    return { assign: false };
  }
  return { assign: true, number: input.nextNumber };
};

// The last day her next Plan may start and keep the place. The days after the
// real end and before that start are uncovered, and a gap of exactly the
// allowed days keeps it (FIX-001). A day the studio closed is not one of them.
// The loss, its notice, the prices and Mi plan all read this one date.
export const founderRenewalDeadline = (
  realEnd: Date,
  rules: Pick<FounderRules, 'founderGapDays' | 'closedDays'>,
): Date =>
  addOpenDays(
    realEnd,
    rules.founderGapDays + 1,
    rules.closedDays ?? noClosedDays,
  );

// booking ADR-0013: a next Plan sold on or before the real end that starts
// inside the next Plan window keeps the place, however long the wait. The
// closed days are left out of it: they move that start by open days (ADR-0024).
const boughtInAdvance = (
  realEnd: Date,
  nextStart: Date | null,
  soldOn: Date | null | undefined,
  closedDays: ClosedDays,
): boolean =>
  nextStart !== null &&
  soldOn !== null &&
  soldOn !== undefined &&
  soldOn.getTime() <= realEnd.getTime() &&
  nextStart <= addOpenDays(realEnd, nextPlanStartWindowDays, closedDays);

export const decideFounderGap = (input: {
  today: Date;
  rules: FounderRules;
  membership: { status: FounderStatus; lostAt: Date | null };
  latestRealEnd: Date | null;
  nextStart: Date | null;
  // The day the next Plan was sold, in Bolivia time.
  nextSoldOn?: Date | null;
}): { lose: false } | { lose: true; reason: 'gap' } => {
  if (input.membership.status === 'lost' || input.latestRealEnd === null) {
    return { lose: false };
  }
  if (
    boughtInAdvance(
      input.latestRealEnd,
      input.nextStart,
      input.nextSoldOn,
      input.rules.closedDays ?? noClosedDays,
    )
  ) {
    return { lose: false };
  }
  const coveredUntil = input.nextStart === null ? input.today : input.nextStart;
  return coveredUntil > founderRenewalDeadline(input.latestRealEnd, input.rules)
    ? { lose: true, reason: 'gap' }
    : { lose: false };
};

// The shown price is the discounted one. The list price travels beside it
// only when a discount applies, so older builds keep reading priceCentavos.
export const priceFounderPlans = <
  T extends {
    classAllowance: number;
    priceCentavos: number;
  },
>(
  plans: T[],
  input: { founder: boolean; percent: number },
): Array<T & { listPriceCentavos?: number }> =>
  plans.map((plan) => {
    if (!input.founder) return plan;
    const priced = founderDiscount({
      classAllowance: plan.classAllowance,
      priceCentavos: plan.priceCentavos,
      percent: input.percent,
    });
    if (priced.discountCentavos === 0) return plan;
    return {
      ...plan,
      priceCentavos: priced.amountDueCentavos,
      listPriceCentavos: plan.priceCentavos,
    };
  });
