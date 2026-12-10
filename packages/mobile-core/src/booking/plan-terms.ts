import { formatBolivianos } from "../money/bolivianos";

type PlanCardPrice = { name: string; priceCentavos: number; listPriceCentavos?: number };

// FIX-017: the card's accessibility label carries the price, and the founder
// price beside the list price, because VoiceOver and Maestro read only the
// label (a hint is skipped when hints are off). Client 08 and Assistant S09.
export function describePlanCardLabel(plan: PlanCardPrice): string {
  const price = formatBolivianos(plan.priceCentavos);
  return plan.listPriceCentavos === undefined
    ? `${plan.name}, ${price}`
    : `${plan.name}, ${price}, antes ${formatBolivianos(plan.listPriceCentavos)}`;
}
