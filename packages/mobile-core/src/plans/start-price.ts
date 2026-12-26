import { discountPercent } from "../money/discount-percent";

type DatedPrice = {
  priceCentavos: number;
  listPriceCentavos?: number;
  /** The last start `priceCentavos` holds for; absent when any day keeps it. */
  discountStartsBy?: string;
};

/**
 * What a plan costs when it starts that day (owner, 2026-12-23): past the last
 * day that keeps the discount it is the list price alone, as the sale charges.
 */
export function priceForStart<Plan extends DatedPrice>(plan: Plan, startsOn: string): Plan {
  const { discountStartsBy, listPriceCentavos } = plan;
  if (
    discountStartsBy === undefined ||
    listPriceCentavos === undefined ||
    startsOn <= discountStartsBy
  ) {
    return plan;
  }
  return { ...plan, priceCentavos: listPriceCentavos, listPriceCentavos: undefined };
}

/** The last day to name under the start dates, while one of them keeps the discount. */
export function discountDeadline(
  plan: DatedPrice,
  firstDay: string,
): { day: string; percent: number } | null {
  const percent = discountPercent(plan);
  const day = plan.discountStartsBy;
  return percent === null || day === undefined || firstDay > day ? null : { day, percent };
}
