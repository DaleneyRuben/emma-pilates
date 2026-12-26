import { PaymentRuleError } from './payment-errors';

const dayMilliseconds = 24 * 60 * 60 * 1_000;

export type StartDateContext = {
  today: Date;
  requested: Date | null;
  startDateLimitDays: number;
  openingDate: Date | null;
};

export type ResolvedStartDate = {
  startsOn: Date;
  chosen: boolean;
};

// booking ADR-0005: today by default, through today plus the Studio Settings
// limit, inclusive. Before the Opening Date the same window starts that day
// (booking ADR-0018), and an earlier one, which apps before 1.7.0 still send,
// is moved to it. A null Opening Date is no presale: nothing is sold without
// one until the studio has opened (booking ADR-0022).
export const resolveStartDate = (
  context: StartDateContext,
): ResolvedStartDate => {
  const { today, requested, openingDate } = context;
  const presale =
    openingDate !== null && openingDate.getTime() > today.getTime();
  const earliest = presale ? openingDate : today;
  const startsOn =
    requested === null || (presale && requested.getTime() < earliest.getTime())
      ? earliest
      : requested;
  const latest =
    earliest.getTime() + context.startDateLimitDays * dayMilliseconds;

  if (startsOn.getTime() < earliest.getTime() || startsOn.getTime() > latest) {
    throw new PaymentRuleError(
      'start_date_out_of_window',
      'Start Date is outside the allowed window',
    );
  }

  return { startsOn, chosen: true };
};
