import type { Prisma } from '../../generated/prisma/client';
import {
  PaymentMethod,
  PaymentState,
  SubscriptionState,
} from '../../generated/prisma/client';
import {
  countedFreezeRequest,
  decideFreezeRequest,
  type FreezeRequestFacts,
} from './freeze';
import { isCivilDate } from './freeze.dto';
import { saleStartsOn } from '../health-pause/load-health-pause';
import { PaymentRuleError } from './payment-errors';
import { boliviaDate } from '../../time/bolivia-time';

type Transaction = Prisma.TransactionClient;

export const parseFreezeCivilDate = (value: string): Date => {
  if (!isCivilDate(value)) {
    throw new PaymentRuleError(
      'invalid_civil_date',
      'La fecha no es un día del calendario.',
    );
  }
  return new Date(`${value}T00:00:00.000Z`);
};

// The earliest start queued after the current end: a future Subscription, or
// a transfer still in review for one (booking ADR-0013). An approved Freeze
// moves it; the client app on 1.6.0 still caps the days with it.
export const loadQueuedRenewalStart = async (
  transaction: Transaction,
  input: { clientId: string; after: Date },
): Promise<{ startsOn: Date; followsFreeze: boolean } | null> => {
  const [renewal, pending] = await Promise.all([
    transaction.subscription.findFirst({
      where: {
        clientId: input.clientId,
        state: SubscriptionState.ACTIVE,
        // A voided sale leaves its plan active, with its start ahead.
        endedByVoid: false,
        startsOn: { gt: input.after },
      },
      orderBy: { startsOn: 'asc' },
      select: {
        startsOn: true,
        payment: { select: { method: true } },
        guestPasses: { where: { deletedAt: null }, select: { id: true } },
      },
    }),
    transaction.payment.findMany({
      where: {
        clientId: input.clientId,
        state: PaymentState.PENDING,
        kind: 'PLAN',
      },
      select: { id: true, purchaseIntentId: true, startsOn: true },
    }),
  ]);
  // A health pause moves a sale still in review (booking ADR-0017).
  const pendingStarts = await Promise.all(
    pending.map((payment) => saleStartsOn(transaction, payment)),
  );
  const starts = [
    ...(renewal === null
      ? []
      : [
          {
            startsOn: renewal.startsOn,
            // As `laterPaidPlans`: a courtesy or a guest pass stays in place.
            followsFreeze:
              renewal.payment !== null &&
              renewal.payment.method !== PaymentMethod.COURTESY &&
              renewal.guestPasses.length === 0,
          },
        ]),
    ...pendingStarts
      .filter((start) => start > input.after)
      .map((startsOn) => ({ startsOn, followsFreeze: true })),
  ];
  return (
    starts.sort(
      (one, other) => one.startsOn.getTime() - other.startsOn.getTime(),
    )[0] ?? null
  );
};

/** Whether an Observation of its Payment holds the plan (ADR-0015). */
export const isPlanHeld = async (
  transaction: Transaction,
  subscriptionId: string,
): Promise<boolean> =>
  (await transaction.paymentObservation.count({
    where: { endedAt: null, payment: { subscription: { id: subscriptionId } } },
  })) > 0;

export const assertFreezeRequestAllowed = async (
  transaction: Transaction,
  input: {
    subscription: {
      id: string;
      clientId: string;
      startsOn: Date;
      endsOn: Date;
      durationDaysSnapshot: number;
      freezes: { state: string }[];
    };
    startsOn: string;
    endsOn: string;
    today: Date;
  },
): Promise<{ frozenDays: number }> => {
  // Booking ADR-0017: none is asked for until the health pause is over.
  const paused = await transaction.healthPause.count({
    where: {
      clientId: input.subscription.clientId,
      deletedAt: null,
      endsOn: { gte: boliviaDate(input.today) },
    },
  });
  const facts: FreezeRequestFacts = {
    subscriptionId: input.subscription.id,
    clientId: input.subscription.clientId,
    durationDays: input.subscription.durationDaysSnapshot,
    endsOn: input.subscription.endsOn,
    today: input.today,
    startsOn: parseFreezeCivilDate(input.startsOn),
    endsOnRequest: parseFreezeCivilDate(input.endsOn),
    existingRequest: countedFreezeRequest(input.subscription.freezes),
    subscriptionStartsOn: input.subscription.startsOn,
    held: await isPlanHeld(transaction, input.subscription.id),
  };
  const decision = decideFreezeRequest(facts);
  if (!decision.allowed || paused > 0) {
    // ADR-0016: the request path answers one code. An installed build that
    // still knows the finer codes keeps working, and the approval path
    // still sends them.
    throw new PaymentRuleError(
      'freeze_not_allowed',
      'Este plan no se puede congelar.',
    );
  }
  return { frozenDays: decision.frozenDays };
};
