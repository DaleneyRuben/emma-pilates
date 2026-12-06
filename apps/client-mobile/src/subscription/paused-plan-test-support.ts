import { addCivilDays, boliviaCivilDate } from "@pilates/mobile-core";

// Shared by the follow-up 331 specs: «Trimestral 36 clases» held by an
// observed payment of Bs 1.862.
const today = boliviaCivilDate(new Date());

export const pausedView = (
  regularization: string,
  extra: Record<string, unknown> = {},
  rejectionReason?: string,
) => ({
  status: "active",
  subscription: {
    id: "subscription-1",
    planName: "Trimestral 36 clases",
    originalClassAllowance: 36,
    remainingClassAllowance: 35,
    startsOn: addCivilDays(today, -7),
    endsOn: addCivilDays(today, 83),
  },
  freeze: null,
  canRequestFreeze: false,
  pause: {
    paymentId: "payment-9",
    reason: "El banco no muestra la transferencia.",
    observedAt: "2026-11-27T15:00:00.000Z",
    amountDueCentavos: 186_200,
    regularization,
    ...(rejectionReason === undefined ? {} : { rejectionReason }),
  },
  ...extra,
});
