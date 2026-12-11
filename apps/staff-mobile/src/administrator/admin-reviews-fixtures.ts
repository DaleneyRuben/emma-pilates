import type { AdminEvaluationDto } from "@pilates/api-contracts";

import { jsonResponse } from "../test-support";
import {
  attendanceReview,
  dayOff,
  rosterBooking,
  sessionRoster,
} from "../test-support/usability-fixtures";

/** E-D41/D41a, D43, D44: the Administrator's reviews, as the boards draw them. */

type Route = (init?: RequestInit) => Response;

export const reviewsPath = "/api/v1/administrator/attendance-reviews";
export const reviewSessionId = "session-review";
export const reviewRosterPath = `/api/v1/administrator/sessions/${reviewSessionId}/roster`;

/** «Mat Pilates · jue 26 nov · 18:00», Daniela marked two. */
export const openReview = attendanceReview({
  reviewId: "review-mat",
  sessionId: reviewSessionId,
  classTypeName: "Mat Pilates",
  branchName: "Achumani",
  trainerName: "Daniela Ortiz",
  startsAt: "2026-11-26T22:00:00.000Z",
  attendedClientNames: ["Isabel Arce", "Valeria Quiroga"],
});
export const olderReview = attendanceReview({
  reviewId: "review-reformer",
  sessionId: "session-older",
  classTypeName: "Reformer Pilates",
  trainerName: "Camila Rojas",
  startsAt: "2026-11-25T13:00:00.000Z",
  attendedClientNames: ["Ana Paz", "Carla Rivas"],
});
export const answeredReview = attendanceReview({
  reviewId: "review-answered",
  sessionId: "session-answered",
  classTypeName: "Cadillac",
  startsAt: "2026-11-24T13:00:00.000Z",
  answer: "someone_attended",
  decidedAt: "2026-11-24T20:00:00.000Z",
});

export const reviewSession = {
  id: reviewSessionId,
  branch: { id: "branch-achumani", name: "Achumani", address: "Calle 16" },
  classType: {
    id: "class-mat",
    name: "Mat Pilates",
    description: "Mat",
    durationMinutes: 50,
  },
  trainerName: "Daniela Ortiz",
  trainerPhoto: null,
  startsAt: "2026-11-26T22:00:00.000Z",
  endsAt: "2026-11-26T22:50:00.000Z",
  capacity: 8,
  bookedCount: 3,
  availableSeats: 5,
  waitlistCount: 0,
};

export const reviewRoster = sessionRoster(
  [
    rosterBooking({
      bookingId: "b-isabel",
      clientName: "Isabel Arce",
      attendanceOutcome: "attended",
    }),
    rosterBooking({
      bookingId: "b-valeria",
      clientName: "Valeria Quiroga",
      attendanceOutcome: "attended",
    }),
    rosterBooking({
      bookingId: "b-lucia",
      clientName: "Lucía Fernández",
      attendanceOutcome: "no_show",
    }),
  ],
  { sessionId: reviewSessionId },
);

/** The routes the review screens read, each overridable. */
export function reviewRoutes(overrides: Record<string, Route> = {}): Record<string, Route> {
  return {
    [reviewsPath]: () => jsonResponse({ items: [openReview, olderReview, answeredReview] }),
    [`/api/v1/sessions/${reviewSessionId}`]: () => jsonResponse(reviewSession),
    [reviewRosterPath]: () => jsonResponse(reviewRoster),
    ...overrides,
  };
}

/** E-D44: Gabriela asks for lun 14 to mié 16 dic. */
export const request = dayOff({
  dayOffId: "33333333-3333-4333-8333-333333333333",
  nutritionistStaffMemberId: "staff-gabriela",
  nutritionistName: "Gabriela Rojas",
  startsOn: "2026-12-14",
  endsOn: "2026-12-16",
  reason: "Congreso de nutrición",
  bookedEvaluations: 3,
});

const evaluation = (
  id: string,
  clientName: string,
  startsAt: string,
  coverage: "paid" | "included",
): AdminEvaluationDto => ({
  evaluationId: id,
  clientName,
  clientPhoto: null,
  nutritionistStaffMemberId: "staff-gabriela",
  nutritionistName: "Gabriela Rojas",
  branchId: "branch-achumani",
  branchName: "Achumani",
  startsAt,
  endsAt: startsAt,
  kind: "first",
  coverage,
});

export const affected = [
  evaluation("ev-isabel", "Isabel Arce", "2026-12-14T14:30:00.000Z", "paid"),
  evaluation("ev-lucia", "Lucía Fernández", "2026-12-15T15:15:00.000Z", "paid"),
  evaluation("ev-sofia", "Sofía Guzmán", "2026-12-16T20:00:00.000Z", "included"),
];

export const daysOffPath = "/api/v1/administrator/days-off";
export const evaluationsPath = "/api/v1/administrator/evaluations";

export function daysOffRoutes(overrides: Record<string, Route> = {}): Record<string, Route> {
  return {
    [daysOffPath]: () => jsonResponse({ items: [request] }),
    [evaluationsPath]: () =>
      jsonResponse({ items: affected, page: 1, pageSize: 100, totalItems: affected.length }),
    ...overrides,
  };
}

/** E-D43: Paola sold Valentina the 8-class pack and reported it. */
export const mistakePaymentId = "payment-valentina";
export const mistakeReportPath = `/api/v1/assistant/payments/${mistakePaymentId}/mistake-report`;
export const paymentPath = `/api/v1/administrator/payments/${mistakePaymentId}`;

export const mistakeReport = {
  report: {
    reason: "Cobré el paquete de 8 clases pero ella quería el de 12. Ya le devolví el efectivo.",
    reportedAt: "2026-11-27T15:05:00.000Z",
    soldByName: "Paola Pérez",
    reportedByName: "Paola Pérez",
  },
};

export const soldPayment = {
  id: mistakePaymentId,
  method: "cash",
  state: "confirmed",
  planId: "plan-8",
  planName: "Paquete de 8 clases",
  durationDays: 30,
  durationMonths: 1,
  classAllowance: 8,
  planPriceCentavos: 47_600,
  creditAppliedCentavos: 0,
  amountDueCentavos: 47_600,
  submittedAt: "2026-11-27T14:20:00.000Z",
  clientName: "Valentina Rojas",
  clientPhoto: null,
};

export function saleMistakeRoutes(overrides: Record<string, Route> = {}): Record<string, Route> {
  return {
    [mistakeReportPath]: () => jsonResponse(mistakeReport),
    [paymentPath]: () => jsonResponse(soldPayment),
    ...overrides,
  };
}
