import {
  answerAttendanceReview,
  approveDaysOff,
  approvePaymentRegularization,
  cancelAdminEvaluation,
  cancelSession,
  confirmPayment,
  observePayment,
  rejectDaysOff,
  rejectPayment,
  rejectPaymentRegularization,
  reopenAttendanceReview,
  type AnswerAttendanceReviewDtoAnswer,
  type PaymentReviewDto,
  type SessionCancellationDto,
} from "@pilates/api-contracts";
import { loadPrivateImageWithRatio } from "@pilates/mobile-core";

export type AdministratorApi = {
  cancelSession: (sessionId: string) => Promise<SessionCancellationDto>;
  confirmPayment: (paymentId: string) => Promise<PaymentReviewDto>;
  loadReceipt: (receiptUrl: string) => Promise<{ aspectRatio: number; uri: string } | null>;
  rejectPayment: (paymentId: string, reason: string) => Promise<PaymentReviewDto>;
  /** Follow-up 331: the money did not arrive; her Plan is held until she regularizes. */
  observePayment: (paymentId: string, reason: string) => Promise<void>;
  approveRegularization: (paymentId: string) => Promise<void>;
  rejectRegularization: (paymentId: string, reason: string) => Promise<void>;
  /** E-D44, for the Administrator and the Coordinator. */
  approveDaysOff: (dayOffId: string) => Promise<void>;
  rejectDaysOff: (dayOffId: string, reason: string) => Promise<void>;
  /** E-D41a «¿Vino alguien?». */
  answerAttendanceReview: (
    reviewId: string,
    answer: AnswerAttendanceReviewDtoAnswer,
  ) => Promise<void>;
  reopenAttendanceReview: (reviewId: string) => Promise<void>;
  /** E-H15: «Liberar horario» (paid) or «Cancelar evaluación» (included). */
  cancelEvaluation: (evaluationId: string) => Promise<void>;
};

/** A refused Administrator request, with the API's problem code when it sent one. */
export class AdministratorApiError extends Error {
  constructor(readonly code: string | null) {
    super("The Administrator request could not be completed");
  }
}

/** A 2xx, or an `AdministratorApiError` with the problem code. */
function requireDecision(response: { status: number; data: unknown }): void {
  if (response.status < 200 || response.status >= 300) {
    const code = (response.data as { code?: unknown } | null)?.code;
    throw new AdministratorApiError(typeof code === "string" ? code : null);
  }
}

function requireSuccessfulResponse({ status }: { status: number }): void {
  if (status < 200 || status >= 300) {
    throw new Error("The Administrator request could not be completed");
  }
}

export function createAdministratorApi(fetcher: typeof globalThis.fetch): AdministratorApi {
  return {
    async cancelSession(sessionId) {
      const response = await cancelSession(sessionId, undefined, fetcher);
      if (response.status < 200 || response.status >= 300) {
        const code = (response.data as { code?: unknown } | null)?.code;
        throw new AdministratorApiError(typeof code === "string" ? code : null);
      }
      return response.data as SessionCancellationDto;
    },
    async confirmPayment(paymentId) {
      const response = await confirmPayment(paymentId, undefined, fetcher);
      requireSuccessfulResponse(response);
      return response.data as PaymentReviewDto;
    },
    // The receipt is a private, authenticated image (mobile-core loader).
    loadReceipt: (receiptUrl) => loadPrivateImageWithRatio(fetcher, receiptUrl),
    async observePayment(paymentId, reason) {
      requireSuccessfulResponse(await observePayment(paymentId, { reason }, undefined, fetcher));
    },
    async approveRegularization(paymentId) {
      requireSuccessfulResponse(await approvePaymentRegularization(paymentId, undefined, fetcher));
    },
    async rejectRegularization(paymentId, reason) {
      requireSuccessfulResponse(
        await rejectPaymentRegularization(paymentId, { reason }, undefined, fetcher),
      );
    },
    async approveDaysOff(dayOffId) {
      requireDecision(await approveDaysOff(dayOffId, undefined, fetcher));
    },
    async rejectDaysOff(dayOffId, reason) {
      requireDecision(await rejectDaysOff(dayOffId, { reason }, undefined, fetcher));
    },
    async answerAttendanceReview(reviewId, answer) {
      requireDecision(await answerAttendanceReview(reviewId, { answer }, undefined, fetcher));
    },
    async reopenAttendanceReview(reviewId) {
      requireDecision(await reopenAttendanceReview(reviewId, undefined, fetcher));
    },
    async cancelEvaluation(evaluationId) {
      requireDecision(await cancelAdminEvaluation(evaluationId, undefined, fetcher));
    },
    async rejectPayment(paymentId, reason) {
      const response = await rejectPayment(paymentId, { reason }, undefined, fetcher);
      requireSuccessfulResponse(response);
      return response.data as PaymentReviewDto;
    },
  };
}
