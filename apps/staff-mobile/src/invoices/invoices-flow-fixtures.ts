import { boliviaCivilDate } from "@pilates/mobile-core";

/** The payments, staff and invoice fixtures of the Staff invoices flow spec. */
const hour = 60 * 60_000;
const yesterdayAt1940 = `${boliviaCivilDate(new Date(Date.now() - 24 * hour))}T23:40:00.000Z`;
export const paymentId = "payment-9";

export const staffMember = (role: string) => ({
  id: "staff-9",
  name: role === "administrator" ? "Paola Mendoza" : "Ana Gutiérrez",
  email: "staff@example.com",
  phone: null,
  role,
  branches: role === "assistant" ? [{ id: "branch-1", name: "Achumani" }] : [],
});

export const waiting = {
  paymentId,
  clientId: "client-9",
  clientName: "Mariana Quiroga",
  purchaseLabel: "Paquete de 8 clases",
  amountDueCentavos: 50_200,
  method: "transfer",
  confirmedAt: yesterdayAt1940,
  voided: false,
  invoiceData: { taxId: "123456", name: "Mariana Quiroga" },
  invoiceIssued: null,
  file: null,
};
export const issued = {
  ...waiting,
  invoiceIssued: { issuedAt: yesterdayAt1940, issuedByName: "Ana Gutiérrez" },
  file: {
    fileName: "factura-000123.jpg",
    mediaType: "image/jpeg",
    byteSize: 248_000,
    uploadedAt: yesterdayAt1940,
    uploadedByName: "Ana Gutiérrez",
  },
};

export const review = (invoiceData: typeof waiting.invoiceData | null) => ({
  id: "payment-1",
  method: "transfer",
  state: "pending",
  planId: "plan-1",
  planName: "Paquete de 8 clases",
  durationMonths: 1,
  classAllowance: 8,
  planPriceCentavos: 50_200,
  creditAppliedCentavos: 0,
  amountDueCentavos: 50_200,
  submittedAt: yesterdayAt1940,
  decidedAt: null,
  rejectionReason: null,
  subscriptionId: null,
  clientName: "Mariana Quiroga",
  invoiceData,
  receipt: null,
  receiptUrl: null,
});

export const pending = {
  id: "payment-1",
  clientName: "Mariana Quiroga",
  planName: "Paquete de 8 clases",
  amountDueCentavos: 50_200,
  submittedAt: yesterdayAt1940,
  receiptAvailable: false,
};
