import {
  cancelBooking,
  cancelBookingLate,
  cancelClientInvitation,
  closeClientOpenPurchase,
  correctClientInvitationEmail,
  createBooking,
  getClientOpenPurchase,
  holdQrPrice,
  inviteClient,
  joinSessionWaitlist,
  leaveWaitlist,
  recordAssistantCashPayment,
  recordBookingArrival,
  releaseQrPrice,
  reportSaleMistake,
  rescheduleBooking,
  resendClientInvitation,
  sendClientVerification,
  undoBookingArrival,
  type AssistantCashPaymentDto,
  type BookingArrivalDto,
  type ClientInvitationDto,
  type ClientInvitationResultDto,
  type InviteClientDto,
  type InvoiceDataDto,
  type OpenPurchaseDto,
  type SaleMistakeDto,
  type ShowQrDto,
  type UnfinishedPurchaseDto,
} from "@pilates/api-contracts";
import { randomUUID } from "expo-crypto";

// Failures keep the stable Problem Details code so screens can word them.
export class AssistantApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | null,
    /** The server wait of a limited email (Retry-After), 0 when none. */
    readonly retryAfterSeconds = 0,
    readonly detail: string | null = null,
    /** The whole problem, for the ones that carry more (price_changed). */
    readonly problem: unknown = null,
  ) {
    super(`The Assistant request failed with ${status}`);
  }
}

export type AssistantApi = {
  /** The key is the same when a lost answer is asked for again (use-retried-request). */
  bookForClient: (
    sessionId: string,
    clientId: string,
    idempotencyKey?: string,
  ) => Promise<{ id: string }>;
  cancelBooking: (bookingId: string) => Promise<void>;
  /** E-R13: inside the window the class is spent; the app has said so. */
  cancelBookingLate: (bookingId: string) => Promise<void>;
  cancelInvitation: (clientId: string) => Promise<void>;
  /** The purchase a Client left open in her app, which stops a sale. */
  findOpenPurchase: (clientId: string) => Promise<UnfinishedPurchaseDto | null>;
  closeOpenPurchase: (purchaseIntentId: string) => Promise<void>;
  correctInvitationEmail: (clientId: string, email: string) => Promise<ClientInvitationDto>;
  inviteClient: (input: InviteClientDto) => Promise<ClientInvitationResultDto>;
  leaveWaitlist: (waitlistEntryId: string) => Promise<void>;
  /** E-H12: reception's «Llegó», and its undo. */
  recordArrival: (bookingId: string) => Promise<BookingArrivalDto>;
  undoArrival: (bookingId: string) => Promise<void>;
  /** E-P08a: «Avisar a administración» about a sale she made. */
  reportSaleMistake: (paymentId: string, reason: string) => Promise<SaleMistakeDto>;
  recordCashPayment: (
    /** The sale's own key, the same on every send (desk-sale-keys). */
    idempotencyKey: string,
    clientId: string,
    planId: string,
    branchId: string,
    startsOn: string | undefined,
    invoiceData: InvoiceDataDto | null,
    /** What the screen said it costs; the API refuses any other amount. */
    expectedAmountCentavos: number,
  ) => Promise<AssistantCashPaymentDto>;
  /** ADR-0019: her price is hers for 15 minutes once the QR is on screen. */
  holdQrPrice: (clientId: string, sale: ShowQrDto) => Promise<void>;
  releaseQrPrice: (clientId: string) => Promise<void>;
  recordFrontDeskTransfer: (
    idempotencyKey: string,
    clientId: string,
    planId: string,
    branchId: string,
    imageAssetId: string,
    startsOn: string | undefined,
    /** Owner, 2026-11-28: the invoice, as with cash; null is «Sin factura». */
    invoiceData: InvoiceDataDto | null,
    expectedAmountCentavos: number,
  ) => Promise<{ id: string; state: string }>;
  rescheduleBooking: (bookingId: string, targetSessionId: string) => Promise<{ id: string }>;
  resendInvitation: (clientId: string) => Promise<ClientInvitationDto>;
  sendVerification: (clientId: string) => Promise<void>;
  waitlistForClient: (
    sessionId: string,
    clientId: string,
    idempotencyKey?: string,
  ) => Promise<{ id: string }>;
};

const jsonHeaders = { "Content-Type": "application/json" };
const idempotent = (key: string = randomUUID()) => ({ ...jsonHeaders, "idempotency-key": key });

function problemField(body: unknown, field: "code" | "detail"): string | null {
  if (typeof body !== "object" || body === null) return null;
  const value = (body as { code?: unknown; detail?: unknown })[field];
  return typeof value === "string" ? value : null;
}

function retryAfter(headers: Headers | undefined): number {
  const seconds = Number(headers?.get("Retry-After") ?? "0");
  return Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
}

// The body type is the caller's: a documented 429 carries no schema.
function requireSuccess(response: { status: number; data: unknown; headers?: Headers }): unknown {
  if (response.status < 200 || response.status >= 300) {
    throw new AssistantApiError(
      response.status,
      problemField(response.data, "code"),
      retryAfter(response.headers),
      problemField(response.data, "detail"),
      response.data,
    );
  }
  return response.data;
}

export function createAssistantApi(fetcher: typeof globalThis.fetch): AssistantApi {
  return {
    async bookForClient(sessionId, clientId, idempotencyKey) {
      const response = await createBooking(
        sessionId,
        { clientId },
        { headers: idempotent(idempotencyKey) },
        fetcher,
      );
      return requireSuccess(response) as { id: string };
    },
    async cancelBooking(bookingId) {
      requireSuccess(await cancelBooking(bookingId, undefined, fetcher));
    },
    async cancelBookingLate(bookingId) {
      requireSuccess(await cancelBookingLate(bookingId, undefined, fetcher));
    },
    async cancelInvitation(clientId) {
      requireSuccess(await cancelClientInvitation(clientId, undefined, fetcher));
    },
    async correctInvitationEmail(clientId, email) {
      const response = await correctClientInvitationEmail(
        clientId,
        { email },
        { headers: jsonHeaders },
        fetcher,
      );
      return requireSuccess(response) as ClientInvitationDto;
    },
    async inviteClient(input) {
      const response = await inviteClient(input, { headers: jsonHeaders }, fetcher);
      return requireSuccess(response) as ClientInvitationResultDto;
    },
    async leaveWaitlist(waitlistEntryId) {
      requireSuccess(await leaveWaitlist(waitlistEntryId, undefined, fetcher));
    },
    async recordFrontDeskTransfer(
      idempotencyKey,
      clientId,
      planId,
      branchId,
      imageAssetId,
      startsOn,
      invoiceData,
      expectedAmountCentavos,
    ) {
      const response = await fetcher(`/api/v1/assistant/clients/${clientId}/transfer-payments`, {
        method: "POST",
        headers: idempotent(idempotencyKey),
        body: JSON.stringify({
          planId,
          branchId,
          imageAssetId,
          ...(startsOn === undefined ? {} : { startsOn }),
          ...(invoiceData === null ? {} : { invoiceData }),
          expectedAmountCentavos,
        }),
      });
      return requireSuccess({
        status: response.status,
        data: await response.json().catch(() => null),
        headers: response.headers,
      }) as { id: string; state: string };
    },
    async holdQrPrice(clientId, sale) {
      requireSuccess(await holdQrPrice(clientId, sale, { headers: jsonHeaders }, fetcher));
    },
    async releaseQrPrice(clientId) {
      requireSuccess(await releaseQrPrice(clientId, undefined, fetcher));
    },
    async recordCashPayment(
      idempotencyKey,
      clientId,
      planId,
      branchId,
      startsOn,
      invoiceData,
      expectedAmountCentavos,
    ) {
      const response = await recordAssistantCashPayment(
        clientId,
        {
          planId,
          branchId,
          ...(startsOn === undefined ? {} : { startsOn }),
          invoiceData,
          expectedAmountCentavos,
        },
        { headers: idempotent(idempotencyKey) },
        fetcher,
      );
      return requireSuccess(response) as AssistantCashPaymentDto;
    },
    async recordArrival(bookingId) {
      const response = await recordBookingArrival(bookingId, undefined, fetcher);
      return requireSuccess(response) as BookingArrivalDto;
    },
    async undoArrival(bookingId) {
      requireSuccess(await undoBookingArrival(bookingId, undefined, fetcher));
    },
    async findOpenPurchase(clientId) {
      const response = await getClientOpenPurchase(clientId, undefined, fetcher);
      return (requireSuccess(response) as OpenPurchaseDto).purchase;
    },
    async closeOpenPurchase(purchaseIntentId) {
      requireSuccess(await closeClientOpenPurchase(purchaseIntentId, undefined, fetcher));
    },
    async reportSaleMistake(paymentId, reason) {
      const response = await reportSaleMistake(paymentId, { reason }, undefined, fetcher);
      return requireSuccess(response) as SaleMistakeDto;
    },
    async rescheduleBooking(bookingId, targetSessionId) {
      const response = await rescheduleBooking(
        bookingId,
        { body: JSON.stringify({ targetSessionId }), headers: jsonHeaders },
        fetcher,
      );
      return requireSuccess(response) as { id: string };
    },
    async resendInvitation(clientId) {
      const response = await resendClientInvitation(clientId, undefined, fetcher);
      return requireSuccess(response) as ClientInvitationDto;
    },
    async sendVerification(clientId) {
      requireSuccess(await sendClientVerification(clientId, undefined, fetcher));
    },
    async waitlistForClient(sessionId, clientId, idempotencyKey) {
      const response = await joinSessionWaitlist(
        sessionId,
        { clientId },
        { headers: idempotent(idempotencyKey) },
        fetcher,
      );
      return requireSuccess(response) as { id: string };
    },
  };
}
