import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { PaymentState } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import type {
  ClientObservedPayment,
  ClientPause,
  PreviousPlan,
} from './client-subscription';

const regularizationStates: Record<string, ClientPause['regularization']> = {
  pending: 'in_review',
  rejected: 'rejected',
};

const observationSelect = {
  reason: true,
  observedAt: true,
  payment: {
    select: { id: true, amountDueCentavos: true, planNameSnapshot: true },
  },
  regularizations: {
    orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
    take: 1,
    select: { state: true, rejectionReason: true },
  },
} satisfies Prisma.PaymentObservationSelect;

const pauseOf = (
  observation: Prisma.PaymentObservationGetPayload<{
    select: typeof observationSelect;
  }>,
): ClientPause => {
  const latest = observation.regularizations[0];
  const regularization =
    latest === undefined
      ? 'awaiting_receipt'
      : (regularizationStates[latest.state] ?? 'awaiting_receipt');
  return {
    paymentId: observation.payment.id,
    reason: observation.reason,
    observedAt: observation.observedAt.toISOString(),
    amountDueCentavos: observation.payment.amountDueCentavos,
    regularization,
    ...(regularization === 'rejected' && latest?.rejectionReason != null
      ? { rejectionReason: latest.rejectionReason }
      : {}),
  };
};

/**
 * Booking ADR-0015 (follow-up 331, C2–C8): Mi plan's hold, from the live
 * Observation on the Plan's Payment and its latest receipt, and the day a
 * voided sale ended the Plan.
 */
export const clientSubscriptionPauseReads = (prisma: PrismaClient) => ({
  readPause: async (subscriptionId: string): Promise<ClientPause | null> => {
    const observation = await prisma.paymentObservation.findFirst({
      where: {
        endedAt: null,
        payment: { subscription: { id: subscriptionId } },
      },
      select: observationSelect,
    });
    return observation === null ? null : pauseOf(observation);
  },
  readObservedPayments: async (
    clientId: string,
  ): Promise<ClientObservedPayment[]> => {
    const observations = await prisma.paymentObservation.findMany({
      where: { endedAt: null, payment: { clientId } },
      orderBy: [{ observedAt: 'asc' }, { id: 'asc' }],
      select: observationSelect,
    });
    return observations.map((observation) => ({
      ...pauseOf(observation),
      planName: observation.payment.planNameSnapshot,
    }));
  },
  // A guest's free class and a voided sale are not a Plan she had.
  readPreviousPlan: (
    clientId: string,
    today: Date,
  ): Promise<PreviousPlan | null> =>
    prisma.subscription
      .findFirst({
        where: {
          clientId,
          endsOn: { lt: today },
          endedByVoid: false,
          guestPasses: { none: {} },
        },
        orderBy: [{ endsOn: 'desc' }, { id: 'desc' }],
        select: { planNameSnapshot: true, endsOn: true },
      })
      .then((row) =>
        row === null
          ? null
          : {
              planName: row.planNameSnapshot,
              endsOn: row.endsOn.toISOString().slice(0, 10),
            },
      ),
  readVoidedOn: (subscriptionId: string): Promise<string | null> =>
    prisma.subscription
      .findUnique({
        where: { id: subscriptionId },
        select: { payment: { select: { state: true, voidedAt: true } } },
      })
      .then((row) =>
        row?.payment?.state === PaymentState.VOIDED &&
        row.payment.voidedAt !== null
          ? boliviaDate(row.payment.voidedAt).toISOString().slice(0, 10)
          : null,
      ),
});
