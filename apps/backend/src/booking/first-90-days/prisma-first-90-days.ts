import { readHealthPauses } from '../health-pause/live-pauses';
import {
  isPausedOn,
  windowDays,
  withoutPausedDays,
  type PausedDates,
} from './paused-days';
import { sweepPlanContactAlerts } from './prisma-plan-contact-alerts';
import { boliviaDate, boliviaInstant } from '../../time/bolivia-time';
import { dateTriggeredPushInstant } from '../../notifications/date-triggered-push';
import {
  classesInsideFirstDays,
  isWithinFirstNinetyDays,
} from './first-90-days-alerts';
import { findReviewBranch } from './google-review';
import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { coveredPlan } from './covered-plan';
import { askAboutFirstClass } from './first-class-question';
import {
  BookingState,
  ContactAlertReason as PrismaContactAlertReason,
  LifecycleMilestone as PrismaLifecycleMilestone,
} from '../../generated/prisma/enums';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { ContactAlertReason } from './first-90-days-alerts';
import type { LifecycleMilestone } from './first-90-days-milestones';
import {
  sendLifecycleMessages,
  type FirstRealPlan,
  type LifecycleSend,
} from './send-lifecycle-messages';
import {
  sweepContactAlerts,
  type ClientAlertState,
} from './sweep-contact-alerts';

const milestoneValues: Record<LifecycleMilestone, PrismaLifecycleMilestone> = {
  day_2: PrismaLifecycleMilestone.DAY_2,
  week_1: PrismaLifecycleMilestone.WEEK_1,
  day_30: PrismaLifecycleMilestone.DAY_30,
  day_90: PrismaLifecycleMilestone.DAY_90,
};

const milestoneNames: Record<PrismaLifecycleMilestone, LifecycleMilestone> = {
  DAY_2: 'day_2',
  WEEK_1: 'week_1',
  DAY_30: 'day_30',
  DAY_90: 'day_90',
};

const reasonValues: Record<ContactAlertReason, PrismaContactAlertReason> = {
  no_booking_7_days: PrismaContactAlertReason.NO_BOOKING_7_DAYS,
  fewer_than_2_classes_by_day_15:
    PrismaContactAlertReason.FEWER_THAN_2_CLASSES_BY_DAY_15,
  fewer_than_4_classes_in_first_30_days:
    PrismaContactAlertReason.FEWER_THAN_4_CLASSES_IN_FIRST_30_DAYS,
  plan_ends_within_5_days: PrismaContactAlertReason.PLAN_ENDS_WITHIN_5_DAYS,
  plan_expired_not_renewed: PrismaContactAlertReason.PLAN_EXPIRED_NOT_RENEWED,
};

const reasonNames: Record<PrismaContactAlertReason, ContactAlertReason> = {
  NO_BOOKING_7_DAYS: 'no_booking_7_days',
  FEWER_THAN_2_CLASSES_BY_DAY_15: 'fewer_than_2_classes_by_day_15',
  FEWER_THAN_4_CLASSES_IN_FIRST_30_DAYS:
    'fewer_than_4_classes_in_first_30_days',
  PLAN_ENDS_WITHIN_5_DAYS: 'plan_ends_within_5_days',
  PLAN_EXPIRED_NOT_RENEWED: 'plan_expired_not_renewed',
};

const firstRealPlan = (
  rows: {
    clientId: string;
    startsOn: Date;
    client: {
      account: { id: string } | null;
      lifecycleMessages: { milestone: PrismaLifecycleMilestone }[];
    };
  }[],
): FirstRealPlan[] => {
  const first = new Map<string, FirstRealPlan>();
  for (const row of rows) {
    if (first.has(row.clientId) || row.client.account === null) continue;
    first.set(row.clientId, {
      clientId: row.clientId,
      accountId: row.client.account.id,
      startsOn: row.startsOn,
      sentMilestones: row.client.lifecycleMessages.map(
        (message) => milestoneNames[message.milestone],
      ),
    });
  }
  return [...first.values()];
};

const withinNinetyDays = (today: Date) => ({
  gte: new Date(today.getTime() - 90 * 24 * 60 * 60 * 1_000),
  lte: today,
});

// Days in a health pause are not days of hers: nothing is sent on them, and
// what is due later waits as many days (booking ADR-0017).
const findFirstRealPlans = async (
  prisma: PrismaClient,
  today: Date,
): Promise<FirstRealPlan[]> => {
  const plans = await prisma.subscription
    .findMany({
      where: {
        ...coveredPlan(prisma),
        plan: { priceCentavos: { gt: 0 } },
        // A Client sent the day-90 message has nothing left to receive, and
        // one asked about her first class today gets the next one tomorrow.
        client: {
          deletedAt: null,
          lifecycleMessages: {
            none: {
              deletedAt: null,
              OR: [
                { milestone: PrismaLifecycleMilestone.DAY_90 },
                {
                  milestone: PrismaLifecycleMilestone.DAY_2,
                  sentAt: { gte: boliviaInstant(today, 0) },
                },
              ],
            },
          },
        },
      },
      orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
      select: {
        clientId: true,
        startsOn: true,
        client: {
          select: {
            account: { select: { id: true } },
            lifecycleMessages: {
              where: { deletedAt: null },
              select: { milestone: true },
            },
          },
        },
      },
    })
    .then(firstRealPlan);
  const pauses = await readHealthPauses(
    prisma,
    plans.map((plan) => plan.clientId),
  );
  return plans.flatMap((plan) => {
    const own = pauses.get(plan.clientId) ?? [];
    return isPausedOn(today, own)
      ? []
      : [
          {
            ...plan,
            startsOn: withoutPausedDays(plan.startsOn, today, own),
          },
        ];
  });
};

const alertStateFrom = (
  startsOn: Date,
  clientId: string,
  bookings: {
    createdAt: Date;
    session: { startsAt: Date };
  }[],
  alerts: {
    reason: PrismaContactAlertReason;
    contactedAt: Date | null;
  }[],
  pauses: readonly PausedDates[],
  instant: Date,
): ClientAlertState => {
  const booked = bookings;
  const today = boliviaDate(instant);
  const lastBookedAt = booked.reduce<Date | null>(
    (latest, booking) =>
      latest === null || booking.createdAt > latest
        ? booking.createdAt
        : latest,
    null,
  );
  const lastClassAt = booked.reduce<Date | null>(
    (latest, { session }) =>
      latest === null || session.startsAt > latest ? session.startsAt : latest,
    null,
  );
  const openUncontacted: ClientAlertState['openUncontacted'] = {};
  const lastContactedAt: ClientAlertState['lastContactedAt'] = {};
  const everOpened: ClientAlertState['everOpened'] = {};
  for (const alert of alerts) {
    const reason = reasonNames[alert.reason];
    everOpened[reason] = true;
    const previous = lastContactedAt[reason];
    if (alert.contactedAt === null) openUncontacted[reason] = true;
    else if (
      previous === undefined ||
      previous === null ||
      alert.contactedAt > previous
    ) {
      lastContactedAt[reason] = alert.contactedAt;
    }
  }
  return {
    clientId,
    startsOn: withoutPausedDays(startsOn, today, pauses),
    lastClassOn:
      lastClassAt === null
        ? null
        : withoutPausedDays(boliviaDate(lastClassAt), today, pauses),
    lastBookedAt,
    hasUpcomingBooking: booked.some(
      (booking) => booking.session.startsAt > instant,
    ),
    bookedClassCount: classesInsideFirstDays(
      startsOn,
      windowDays(startsOn, 15, pauses),
      booked.map((booking) => booking.session.startsAt),
    ),
    bookedClassCount30: classesInsideFirstDays(
      startsOn,
      windowDays(startsOn, 30, pauses),
      booked.map((booking) => booking.session.startsAt),
    ),
    openUncontacted,
    lastContactedAt,
    everOpened,
  };
};

const findClientAlertStates = async (
  prisma: PrismaClient,
  instant: Date,
): Promise<ClientAlertState[]> => {
  // The clock starts at each Client's first real Plan; a renewal within the
  // window never restarts it.
  const today = boliviaDate(instant);
  const firstPlans = (
    client: Prisma.ClientWhereInput,
    startsOn: Prisma.DateTimeFilter,
  ) =>
    prisma.subscription.groupBy({
      by: ['clientId'],
      where: {
        ...coveredPlan(prisma),
        plan: { priceCentavos: { gt: 0 } },
        client: { deletedAt: null, ...client },
      },
      _min: { startsOn: true },
      having: { startsOn: { _min: startsOn } },
    });
  // Paused days are not days of hers, so those Clients are inside the ninety
  // days for longer than the calendar says.
  const [recent, paused] = await Promise.all([
    firstPlans({}, withinNinetyDays(today)),
    firstPlans({ healthPauses: { some: { deletedAt: null } } }, { lte: today }),
  ]);
  const firstStarts = new Map<string, Date>();
  for (const row of [...recent, ...paused]) {
    if (row._min.startsOn !== null)
      firstStarts.set(row.clientId, row._min.startsOn);
  }
  const clientIds = [...firstStarts.keys()];
  if (clientIds.length === 0) return [];
  const [pauses, bookings, alerts] = await Promise.all([
    readHealthPauses(prisma, clientIds),
    prisma.booking.findMany({
      where: { clientId: { in: clientIds }, state: BookingState.BOOKED },
      select: {
        clientId: true,
        createdAt: true,
        session: { select: { startsAt: true } },
      },
    }),
    prisma.contactAlert.findMany({
      where: { clientId: { in: clientIds }, deletedAt: null },
      select: { clientId: true, reason: true, contactedAt: true },
    }),
  ]);
  const bookingsByClient = new Map<string, typeof bookings>();
  for (const booking of bookings) {
    const list = bookingsByClient.get(booking.clientId) ?? [];
    list.push(booking);
    bookingsByClient.set(booking.clientId, list);
  }
  const alertsByClient = new Map<string, typeof alerts>();
  for (const alert of alerts) {
    const list = alertsByClient.get(alert.clientId) ?? [];
    list.push(alert);
    alertsByClient.set(alert.clientId, list);
  }
  return [...firstStarts.entries()]
    .filter(([clientId, startsOn]) => {
      const own = pauses.get(clientId) ?? [];
      return (
        !isPausedOn(today, own) &&
        isWithinFirstNinetyDays(withoutPausedDays(startsOn, today, own), today)
      );
    })
    .map(([clientId, startsOn]) =>
      alertStateFrom(
        startsOn,
        clientId,
        bookingsByClient.get(clientId) ?? [],
        alertsByClient.get(clientId) ?? [],
        pauses.get(clientId) ?? [],
        instant,
      ),
    );
};

const recordLifecycle = async (
  transaction: Prisma.TransactionClient,
  recordNotification: NotificationRecorder,
  send: LifecycleSend,
  sentAt: Date,
): Promise<boolean> => {
  const inserted = await transaction.lifecycleMessage.createMany({
    data: {
      clientId: send.clientId,
      milestone: milestoneValues[send.milestone],
      sentAt,
    },
    skipDuplicates: true,
  });
  if (inserted.count === 0) return false;
  if (send.notification !== null) {
    await recordNotification(transaction, send.notification);
  }
  return true;
};

const openContactAlerts = (
  prisma: PrismaClient,
  alerts: { clientId: string; reason: ContactAlertReason }[],
  openedAt: Date,
): Promise<number> =>
  prisma.contactAlert
    .createMany({
      data: alerts.map((alert) => ({
        clientId: alert.clientId,
        reason: reasonValues[alert.reason],
        openedAt,
      })),
      skipDuplicates: true,
    })
    .then((result) => result.count);

export const createFirst90DaysJob = (
  prisma: PrismaClient,
  now: () => Date = () => new Date(),
  recordNotification: NotificationRecorder,
) => ({
  execute: async () => {
    const instant = now();
    const today = boliviaDate(instant);
    const occurredAt = dateTriggeredPushInstant(instant);
    const record = (send: LifecycleSend) =>
      prisma.$transaction((transaction) =>
        recordLifecycle(transaction, recordNotification, send, instant),
      );
    // The question goes first, so the others know who heard from us today.
    const sendMessages = async (morning: Date): Promise<{ sent: number }> => {
      const [asked] = await Promise.allSettled([
        askAboutFirstClass(prisma, morning, record),
      ]);
      const [counted] = await Promise.allSettled([
        sendLifecycleMessages({
          today,
          occurredAt: morning,
          findFirstRealPlans: () => findFirstRealPlans(prisma, today),
          findReviewBranch: (clientId) => findReviewBranch(prisma, clientId),
          record,
        }),
      ]);
      if (asked.status === 'rejected' && counted.status === 'rejected') {
        const errors = [asked.reason, counted.reason];
        throw new AggregateError(errors, errors.map(String).join('; '));
      }
      if (asked.status === 'rejected') throw asked.reason;
      if (counted.status === 'rejected') throw counted.reason;
      return { sent: asked.value.sent + counted.value.sent };
    };
    // A lifecycle message that fails must not keep the alerts from opening:
    // its failure is raised once the alerts are swept.
    const messages =
      occurredAt === null
        ? Promise.resolve({ sent: 0 })
        : sendMessages(occurredAt);
    const [sending, alerts, plans] = await Promise.allSettled([
      messages,
      sweepContactAlerts({
        today,
        findClientStates: () => findClientAlertStates(prisma, instant),
        open: (rows) => openContactAlerts(prisma, rows, instant),
      }),
      sweepPlanContactAlerts(prisma, instant),
    ]);
    if (sending.status === 'rejected') throw sending.reason;
    if (alerts.status === 'rejected') throw alerts.reason;
    if (plans.status === 'rejected') throw plans.reason;
    return {
      messages: sending.value.sent,
      alerts: alerts.value.opened + plans.value.opened,
    };
  },
});
