import {
  BookingState,
  FreezeState,
  PaymentKind,
  PaymentMethod,
  PaymentState,
  PurchaseIntentState,
  SubscriptionState,
  type Prisma,
} from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { hasSpendableExtra } from '../commands/net-allowance';

type Reader = Pick<Prisma.TransactionClient, 'subscription'>;

export type PlanOutOfClasses = {
  id: string;
  accountId: string;
  /** When the last class went: it started, or a late cancellation took it. */
  ranOutAt: Date;
};

// A paid Plan in force with nothing left, whose Client can renew today: no
// pause, no purchase under way and no Plan already bought. A single class is
// not a Plan she renews.
const outOfClasses = (now: Date): Prisma.SubscriptionWhereInput => {
  const today = boliviaDate(now);
  const live = { state: SubscriptionState.ACTIVE, endedByVoid: false };
  const notOver = { deletedAt: null, endsOn: { gte: today } };
  return {
    ...live,
    remainingClassAllowance: 0,
    originalClassAllowance: { gt: 1 },
    startsOn: { lte: today },
    endsOn: { gte: today },
    NOT: [
      { payment: { is: { method: PaymentMethod.COURTESY } } },
      { payment: { is: { observations: { some: { endedAt: null } } } } },
    ],
    client: {
      deletedAt: null,
      account: { is: { deletedAt: null } },
      bookings: {
        none: {
          state: BookingState.BOOKED,
          session: { startsAt: { gt: now } },
        },
      },
      subscriptions: {
        none: {
          ...live,
          OR: [
            { startsOn: { gt: today } },
            { endsOn: { gte: today }, remainingClassAllowance: { gt: 0 } },
          ],
        },
      },
      payments: {
        none: { kind: PaymentKind.PLAN, state: PaymentState.PENDING },
      },
      purchaseIntents: {
        none: { state: PurchaseIntentState.OPEN, expiresAt: { gt: now } },
      },
      freezes: { none: { ...notOver, state: FreezeState.APPROVED } },
      healthPauses: { none: notOver },
    },
  };
};

const latest = (dates: readonly Date[]): Date =>
  dates.reduce((last, date) => (date > last ? date : last));

/** Every such Plan, or the one asked for. */
export const findPlansOutOfClasses = async (
  reader: Reader,
  input: { now: Date; subscriptionId?: string },
): Promise<PlanOutOfClasses[]> => {
  const rows = await reader.subscription.findMany({
    where: {
      ...outOfClasses(input.now),
      ...(input.subscriptionId === undefined
        ? {}
        : { id: input.subscriptionId }),
    },
    orderBy: { id: 'asc' },
    select: {
      id: true,
      activatedAt: true,
      client: { select: { account: { select: { id: true } } } },
      allowanceAdjustments: {
        where: { deletedAt: null },
        select: { classes: true, createdAt: true },
      },
      // A moved class counts on its new day alone.
      bookings: {
        where: { state: { not: BookingState.RESCHEDULED } },
        select: { cancelledAt: true, session: { select: { startsAt: true } } },
      },
    },
  });
  return rows.flatMap(({ client, ...plan }) =>
    client.account === null || hasSpendableExtra(plan.allowanceAdjustments)
      ? []
      : [
          {
            id: plan.id,
            accountId: client.account.id,
            ranOutAt: latest([
              plan.activatedAt,
              ...plan.allowanceAdjustments.map(({ createdAt }) => createdAt),
              ...plan.bookings.map(
                ({ cancelledAt, session }) => cancelledAt ?? session.startsAt,
              ),
            ]),
          },
        ],
  );
};

/** What Inicio asks: the same rule as the notice, without waiting a day. */
export const isOutOfClasses = async (
  reader: Reader,
  input: { now: Date; subscriptionId: string },
): Promise<boolean> => (await findPlansOutOfClasses(reader, input)).length > 0;
