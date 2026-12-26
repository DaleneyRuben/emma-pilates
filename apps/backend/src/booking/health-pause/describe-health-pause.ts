import type { Prisma } from '../../generated/prisma/client';
import { BookingState } from '../../generated/prisma/client';
import { addCivilDays, boliviaInstant } from '../../time/bolivia-time';
import type { LoadedHealthPause } from './load-health-pause';
import type { HealthPauseDates, HealthPauseReturn } from './plan-health-pause';
import { findFounderToRecover } from './recover-founder';
import { pausedDays, type StoredHealthPause } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

export type HealthPauseClassReason =
  /** Booked inside the pause, or with a plan that no longer covers the day. */
  'cancelled' | 'no_show' | 'unmarked' | 'late_cancellation';

export type HealthPauseClassLine = {
  bookingId: string;
  startsAt: Date;
  classTypeName: string;
  branchName: string;
  reason: HealthPauseClassReason;
};

export type HealthPausePreview = {
  action: 'grant' | 'change' | 'end' | 'remove';
  startsOn: Date;
  endsOn: Date;
  days: number;
  canBookFrom: Date;
  plan: {
    subscriptionId: string;
    planName: string;
    endsOn: Date;
    endsOnAfter: Date;
  };
  /** The other plan of a pause two plans share. */
  otherPlans: HealthPausePreview['plan'][];
  nextPlans: {
    planName: string;
    /** Its payment is not confirmed yet. */
    pending: boolean;
    startsOn: Date;
    startsOnAfter: Date;
  }[];
  /** The normal pause: `endsOnAfter` is null when it is taken away. */
  freezes: {
    startsOn: Date;
    endsOn: Date;
    effect: 'request_withdrawn' | 'removed' | 'shortened' | 'restored';
    endsOnAfter: Date | null;
  }[];
  returnedClasses: HealthPauseClassLine[];
  cancelledBookings: HealthPauseClassLine[];
  countedAgain: HealthPauseClassLine[];
  /**
   * Bookings this pause had cancelled on days it no longer pauses: they are
   * not booked again.
   */
  cancelledBookingsNotRestored: number;
  waitlists: Omit<HealthPauseClassLine, 'bookingId' | 'reason'>[];
  /** She lost her founder place to the gap, and this closes it. */
  recoversFounderPlace: boolean;
  notifiesClient: boolean;
};

export type HealthPauseDecision = {
  action: HealthPausePreview['action'];
  clientId: string;
  now: Date;
  dates: HealthPauseDates;
  current: StoredHealthPause | null;
  subscriptionId: string;
  loaded: LoadedHealthPause;
  planDates: ReadonlyMap<string, HealthPauseDates>;
  saleStarts: ReadonlyMap<string, Date>;
  returns: readonly HealthPauseReturn[];
  freezes: HealthPausePreview['freezes'];
};

const sessionSelect = {
  startsAt: true,
  classType: { select: { name: true } },
  branch: { select: { name: true } },
} satisfies Prisma.SessionSelect;

const sessionLine = (session: {
  startsAt: Date;
  classType: { name: string };
  branch: { name: string };
}) => ({
  startsAt: session.startsAt,
  classTypeName: session.classType.name,
  branchName: session.branch.name,
});

// Said with what the person reading knows: why it had been lost.
const reasonOf = (booking: {
  state: string;
  attendanceRecord: object | null;
}): HealthPauseClassReason =>
  booking.state === BookingState.CANCELLED
    ? 'late_cancellation'
    : booking.attendanceRecord === null
      ? 'unmarked'
      : 'no_show';

const readClasses = async (
  transaction: Transaction,
  decision: HealthPauseDecision,
) => {
  const { current, returns } = decision;
  const before = new Set(
    (current?.returnedClasses ?? []).map((item) => item.bookingId),
  );
  const kept = new Set(returns.map((item) => item.bookingId));
  const fresh = returns.filter((item) => !before.has(item.bookingId));
  const again = new Set(
    (current?.returnedClasses ?? [])
      .filter((item) => item.cause !== 'cancelled' && !kept.has(item.bookingId))
      .map((item) => item.bookingId),
  );
  const cancelled = new Set(
    fresh
      .filter((item) => item.cause === 'cancelled')
      .map((item) => item.bookingId),
  );
  const rows = await transaction.booking.findMany({
    where: {
      id: { in: [...fresh.map((item) => item.bookingId), ...again] },
    },
    orderBy: { session: { startsAt: 'asc' } },
    select: {
      id: true,
      state: true,
      attendanceRecord: { select: { bookingId: true } },
      session: { select: sessionSelect },
    },
  });
  const lines = rows.map((row): HealthPauseClassLine => ({
    bookingId: row.id,
    ...sessionLine(row.session),
    reason: cancelled.has(row.id) ? 'cancelled' : reasonOf(row),
  }));
  return {
    cancelledBookings: lines.filter((line) => cancelled.has(line.bookingId)),
    countedAgain: lines.filter((line) => again.has(line.bookingId)),
    returnedClasses: lines.filter(
      (line) => !cancelled.has(line.bookingId) && !again.has(line.bookingId),
    ),
  };
};

const readNextPlans = async (
  transaction: Transaction,
  { loaded, planDates, saleStarts, subscriptionId }: HealthPauseDecision,
): Promise<HealthPausePreview['nextPlans']> => {
  const moved = (before: Date, after: Date | undefined): after is Date =>
    after !== undefined && after.getTime() !== before.getTime();
  const plans = await transaction.subscription.findMany({
    where: { id: { in: [...loaded.stored.keys()], not: subscriptionId } },
    select: { id: true, planNameSnapshot: true },
  });
  const sales = [...loaded.saleStarts.keys()];
  const [payments, intents] = await Promise.all([
    transaction.payment.findMany({
      where: { id: { in: sales } },
      select: { id: true, planNameSnapshot: true },
    }),
    transaction.purchaseIntent.findMany({
      where: { id: { in: sales } },
      select: { id: true, planNameSnapshot: true },
    }),
  ]);
  return [
    ...plans.flatMap((plan) => {
      const { startsOn } = loaded.stored.get(plan.id)!;
      const after = planDates.get(plan.id)?.startsOn;
      return moved(startsOn, after)
        ? [
            {
              planName: plan.planNameSnapshot,
              pending: false,
              startsOn,
              startsOnAfter: after,
            },
          ]
        : [];
    }),
    ...[...payments, ...intents].flatMap((sale) => {
      const startsOn = loaded.saleStarts.get(sale.id)!;
      const after = saleStarts.get(sale.id);
      return moved(startsOn, after)
        ? [
            {
              planName: sale.planNameSnapshot,
              pending: true,
              startsOn,
              startsOnAfter: after,
            },
          ]
        : [];
    }),
  ].sort((one, other) => one.startsOn.getTime() - other.startsOn.getTime());
};

const countNotRestored = async (
  transaction: Transaction,
  { current, dates, action }: HealthPauseDecision,
): Promise<number> => {
  const cancelled = (current?.returnedClasses ?? []).filter(
    (item) => item.cause === 'cancelled',
  );
  if (cancelled.length === 0) return 0;
  const inside = {
    gte: boliviaInstant(dates.startsOn, 0),
    lt: boliviaInstant(addCivilDays(dates.endsOn, 1), 0),
  };
  return transaction.booking.count({
    where: {
      id: { in: cancelled.map((item) => item.bookingId) },
      ...(action === 'remove'
        ? {}
        : { NOT: { session: { startsAt: inside } } }),
    },
  });
};

const readWaitlists = async (
  transaction: Transaction,
  { clientId, dates, now, action }: HealthPauseDecision,
): Promise<HealthPausePreview['waitlists']> => {
  if (action === 'remove' || action === 'end') return [];
  const from = boliviaInstant(dates.startsOn, 0);
  const entries = await transaction.waitlistEntry.findMany({
    where: {
      clientId,
      closedAt: null,
      session: {
        startsAt: {
          gte: from > now ? from : now,
          lt: boliviaInstant(addCivilDays(dates.endsOn, 1), 0),
        },
      },
    },
    orderBy: { session: { startsAt: 'asc' } },
    select: { session: { select: sessionSelect } },
  });
  return entries.map((entry) => sessionLine(entry.session));
};

/** A decision in the words of the review step, before anything is written. */
export const describeHealthPause = async (
  transaction: Transaction,
  decision: HealthPauseDecision,
): Promise<HealthPausePreview> => {
  const { action, dates, current, loaded, subscriptionId } = decision;
  const plan = await transaction.subscription.findUniqueOrThrow({
    where: { id: subscriptionId },
    select: { planNameSnapshot: true },
  });
  return {
    action,
    ...dates,
    days: pausedDays(dates),
    canBookFrom: addCivilDays(dates.endsOn, 1),
    plan: {
      subscriptionId,
      planName: plan.planNameSnapshot,
      endsOn: loaded.stored.get(subscriptionId)!.endsOn,
      endsOnAfter: decision.planDates.get(subscriptionId)!.endsOn,
    },
    otherPlans: [],
    nextPlans: await readNextPlans(transaction, decision),
    freezes: decision.freezes,
    ...(await readClasses(transaction, decision)),
    cancelledBookingsNotRestored: await countNotRestored(transaction, decision),
    waitlists: await readWaitlists(transaction, decision),
    recoversFounderPlace:
      action !== 'remove' &&
      (await findFounderToRecover(transaction, {
        ...decision,
        plans: loaded.facts.plans,
      })) !== null,
    notifiesClient:
      current === null ||
      action !== 'change' ||
      current.startsOn.getTime() !== dates.startsOn.getTime() ||
      current.endsOn.getTime() !== dates.endsOn.getTime(),
  };
};
