import { useState } from "react";

/** What `409 price_changed` answers, beside the amount the screen had shown. */
export type PriceChange = {
  shownCentavos: number;
  amountDueCentavos: number;
  listPriceCentavos: number;
  reason: string;
};

type Price = { priceCentavos: number; listPriceCentavos?: number };

/** Reads the refusal of a sale whose price moved; null for any other answer. */
export function priceChangeOf(body: unknown, shownCentavos: number): PriceChange | null {
  if (typeof body !== "object" || body === null) return null;
  const problem = body as Record<string, unknown>;
  const { amountDueCentavos, listPriceCentavos, reason } = problem;
  if (
    problem.code !== "price_changed" ||
    typeof amountDueCentavos !== "number" ||
    typeof listPriceCentavos !== "number"
  ) {
    return null;
  }
  return { shownCentavos, amountDueCentavos, listPriceCentavos, reason: String(reason) };
}

/**
 * The price a payment screen shows and sends, and the change it must ask
 * about. The API creates nothing at a price she has not seen: `ask` opens «El
 * precio cambió», `settle` closes it and leaves the new price on the screen.
 * `initial` is a change another screen met, so this one opens asking about it.
 */
export function usePriceChange(initial: PriceChange | null = null) {
  const [price, setPrice] = useState<Price | null>(null);
  const [change, setChange] = useState<PriceChange | null>(initial);

  return {
    /** What the screen loaded, at the price the API last named. */
    priced: <Shown extends Price>(shown: Shown): Shown =>
      price === null ? shown : { ...shown, ...price },
    change,
    /** A second change while the sheet is open keeps the amount she first saw. */
    ask: (next: PriceChange) =>
      setChange((open) => (open === null ? next : { ...next, shownCentavos: open.shownCentavos })),
    /**
     * Another start date: a price named for one day says nothing about the
     * others while the discount depends on the day.
     */
    dayChanged: (plan: { discountStartsBy?: string }) => {
      if (plan.discountStartsBy !== undefined) setPrice(null);
    },
    settle: () => {
      if (change === null) return;
      setPrice({
        priceCentavos: change.amountDueCentavos,
        listPriceCentavos:
          change.listPriceCentavos > change.amountDueCentavos
            ? change.listPriceCentavos
            : undefined,
      });
      setChange(null);
    },
  };
}
