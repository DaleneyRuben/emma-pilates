import { formatMoney } from "@pilates/api-contracts";

// E-P01 / E-P02: on the staff sale the Plan's name already carries its class
// count, so the card says only how long it lasts and the hero only the list
// price. The Client catalog keeps its own words (mobile-core plan-terms).

export function staffPlanValidity(plan: { durationDays: number }): string {
  return `Válido ${plan.durationDays} ${plan.durationDays === 1 ? "día" : "días"}`;
}

export function staffPlanPrice(plan: {
  priceCentavos: number;
  listPriceCentavos?: number;
}): string {
  return `Precio · ${formatMoney(plan.listPriceCentavos ?? plan.priceCentavos)}`;
}
