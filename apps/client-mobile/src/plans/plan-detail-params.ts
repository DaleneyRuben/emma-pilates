import type { PriceChange } from "@pilates/mobile-core";

export type PlanDetailParams = {
  planId: string;
  /** «Subir otro comprobante» found another price: the Plan opens asking about it (ADR-0019). */
  priceChange?: PriceChange;
  /** The start that payment had, kept while she can still choose it. */
  startsOn?: string;
};
