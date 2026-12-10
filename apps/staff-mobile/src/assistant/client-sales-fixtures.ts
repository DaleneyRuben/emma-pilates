import type { ClientSaleDto } from "@pilates/api-contracts";

/** One sale on her ficha's «Ventas» card (E-C15, BG-11). */
export const clientSale = (overrides: Partial<ClientSaleDto> = {}): ClientSaleDto => ({
  paymentId: "payment-1",
  kind: "plan",
  planName: "Trimestral 36 clases",
  amountCentavos: 186_200,
  method: "cash",
  state: "confirmed",
  branchName: "Achumani",
  soldAt: new Date().toISOString(),
  soldByName: "Ana Méndez",
  soldByYou: true,
  mistakeReportedAt: null,
  ...overrides,
});

/** E-C15: today's own cash sale, and an older QR sale she already reported. */
export const c15Sales = (): ClientSaleDto[] => [
  clientSale(),
  clientSale({
    paymentId: "payment-2",
    planName: "Paquete de 8 clases",
    amountCentavos: 47_600,
    method: "transfer",
    // The API names no Branch for a transfer, so the line has none.
    branchName: null,
    soldAt: "2026-11-02T14:00:00.000Z",
    soldByYou: true,
    mistakeReportedAt: "2026-11-03T15:00:00.000Z",
  }),
];
