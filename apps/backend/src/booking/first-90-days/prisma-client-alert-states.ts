import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import {
  BookingState,
  ContactAlertReason as PrismaContactAlertReason,
  FreezeState,
} from '../../generated/prisma/enums';
import { boliviaDate } from '../../time/bolivia-time';
import {
  readApprovedFreezes,
  readHealthPauses,
} from '../health-pause/live-pauses';
import { coveredPlan } from './covered-plan';
import {
  classesInsideFirstDays,
  isWithinFirstNinetyDays,
  type ContactAlertReason,
} from './first-90-days-alerts';
import {
  isPausedOn,
  windowDays,
  withoutPausedDays,
  type PausedDates,
} from './paused-days';
import { readCoveredSince } from './prisma-covered-since';
import { realPlanWhere } from './prisma-plan-contact-alerts';
import type { ClientAlertState } from './sweep-contact-alerts';

const reasonNames: Record<PrismaContactAlertReason, ContactAlertReason> = {
  NO_BOOKING_7_DAYS: 'no_booking_7_days',
  FEWER_THAN_2_CLASSES_BY_DAY_15: 'fewer_than_2_classes_by_day_15',
  FEWER_THAN_4_CLASSES_IN_FIRST_30_DAYS:
    'fewer_than_4_classes_in_first_30_days',
  PLAN_ENDS_WITHIN_5_DAYS: 'plan_ends_within_5_days',
  PLAN_EXPIRED_NOT_RENEWED: 'plan_expired_not_renewed',
};

const approvedFreeze = {
  state: FreezeState.APPROVED,
  deletedAt: null,
} satisfies Prisma.FreezeWhereInput;

const withinNinetyDays = (today: Date) => ({
  gte: new Date(today.getTime() - 90 * 24 * 60 * 60 * 1_000),
  lte: today,
});

const alertStateFrom = (
  startsOn: Date,
  coveredOn: Date | null,
  clientId: string,
  bookings: {
    createdAt: Date;
    session: { startsAt: Date };
  }[],
  alerts: {
    reason: PrismaContactAlertReason;
    openedAt: Date;
    contactedAt: Date | null;
  }[],
  // A Freeze or a health pause: she could not book on a day of either.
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
  const isNew = isWithinFirstNinetyDays(
    withoutPausedDays(startsOn, today, pauses),
    today,
  );
  const openUncontacted: ClientAlertState['openUncontacted'] = {};
  const lastContactedAt: ClientAlertState['lastContactedAt'] = {};
  const everOpened: ClientAlertState['everOpened'] = {};
  // Later, what the team saw or did on the plans before a gap is past.
  const current = alerts.filter(
    (alert) =>
      isNew || coveredOn === null || boliviaDate(alert.openedAt) >= coveredOn,
  );
  for (const alert of current) {
    const reason = reasonNames[alert.reason];
    everOpened[reason] = true;
    const previous = lastContactedAt[reason];
    if (alert.contactedAt === null) {
      // One a booking answered no longer keeps a new one from opening.
      openUncontacted[reason] =
        lastBookedAt === null || lastBookedAt <= alert.openedAt;
    } else if (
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
    coveredSince:
      coveredOn === null ? null : withoutPausedDays(coveredOn, today, pauses),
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

export const findClientAlertStates = async (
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
  // days for longer than the calendar says. Later, who has a plan is followed
  // too, for one reason alone.
  const [recent, paused, covered] = await Promise.all([
    firstPlans({}, withinNinetyDays(today)),
    firstPlans(
      {
        OR: [
          { healthPauses: { some: { deletedAt: null } } },
          { freezes: { some: approvedFreeze } },
        ],
      },
      { lte: today },
    ),
    firstPlans(
      {
        subscriptions: {
          some: {
            ...realPlanWhere,
            startsOn: { lte: today },
            endsOn: { gte: today },
          },
        },
      },
      { lte: today },
    ),
  ]);
  const firstStarts = new Map<string, Date>();
  for (const row of [...recent, ...paused, ...covered]) {
    if (row._min.startsOn !== null)
      firstStarts.set(row.clientId, row._min.startsOn);
  }
  const clientIds = [...firstStarts.keys()];
  if (clientIds.length === 0) return [];
  const [pauses, freezes, coveredOn, bookings, alerts] = await Promise.all([
    readHealthPauses(prisma, clientIds),
    readApprovedFreezes(prisma, clientIds),
    readCoveredSince(prisma, clientIds, today),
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
      select: {
        clientId: true,
        reason: true,
        openedAt: true,
        contactedAt: true,
      },
    }),
  ]);
  const bookingsByClient = new Map<string, typeof bookings>();
  for (const booking of bookings) {
    const list = bookingsByClient.get(booking.clientId) ?? [];
    list.push(booking);
    bookingsByClient.set(booking.clientId, list);
  }
  const pausesOf = (clientId: string) => [
    ...(pauses.get(clientId) ?? []),
    ...(freezes.get(clientId) ?? []),
  ];
  const alertsByClient = new Map<string, typeof alerts>();
  for (const alert of alerts) {
    const list = alertsByClient.get(alert.clientId) ?? [];
    list.push(alert);
    alertsByClient.set(alert.clientId, list);
  }
  return [...firstStarts.entries()]
    .filter(([clientId, startsOn]) => {
      const own = pausesOf(clientId);
      return (
        !isPausedOn(today, own) &&
        (coveredOn.has(clientId) ||
          isWithinFirstNinetyDays(
            withoutPausedDays(startsOn, today, own),
            today,
          ))
      );
    })
    .map(([clientId, startsOn]) =>
      alertStateFrom(
        startsOn,
        coveredOn.get(clientId) ?? null,
        clientId,
        bookingsByClient.get(clientId) ?? [],
        alertsByClient.get(clientId) ?? [],
        pausesOf(clientId),
        instant,
      ),
    );
};
