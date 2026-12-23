import { sweepEach } from '../../jobs/sweep-each';
import {
  AttendanceOutcome,
  BookingState,
  LifecycleMilestone,
  SubscriptionState,
} from '../../generated/prisma/enums';
import type { PrismaClient } from '../../generated/prisma/client';
import {
  addCivilDays,
  boliviaDate,
  boliviaInstant,
} from '../../time/bolivia-time';
import { hasSpendableExtra } from '../commands/net-allowance';
import { clientsInHealthPause } from '../health-pause/live-pauses';
import {
  lifecycleNotification,
  type LifecycleSend,
} from './send-lifecycle-messages';

// Attendance marked later than this asks nothing: the class is old news.
const daysToAsk = 3;

/**
 * The Clients to ask about their first class (idea 5, owner 2026-12-23): the
 * first one they booked and were not marked absent from, once it is marked
 * attended, from the next day until three days after. Only with a class left
 * on a paid Plan, its own or an extra one, as the message invites to book the next one.
 */
const findClientsToAsk = async (
  prisma: PrismaClient,
  today: Date,
): Promise<{ clientId: string; accountId: string }[]> => {
  const since = boliviaInstant(addCivilDays(today, -daysToAsk), 0);
  const until = boliviaInstant(today, 0);
  const attended = await prisma.booking.findMany({
    where: {
      state: BookingState.BOOKED,
      session: { startsAt: { gte: since, lt: until } },
      attendanceRecord: { is: { outcome: AttendanceOutcome.ATTENDED } },
      client: {
        deletedAt: null,
        account: { isNot: null },
        lifecycleMessages: {
          none: { milestone: LifecycleMilestone.DAY_2, deletedAt: null },
        },
        subscriptions: {
          some: {
            state: SubscriptionState.ACTIVE,
            endsOn: { gte: today },
            plan: { priceCentavos: { gt: 0 } },
          },
        },
      },
    },
    select: {
      clientId: true,
      client: {
        select: {
          subscriptions: {
            where: {
              state: SubscriptionState.ACTIVE,
              endsOn: { gte: today },
              plan: { priceCentavos: { gt: 0 } },
            },
            select: {
              remainingClassAllowance: true,
              allowanceAdjustments: {
                where: { deletedAt: null },
                select: { classes: true },
              },
            },
          },
        },
      },
    },
  });
  const withClassLeft = attended.filter(({ client }) =>
    client.subscriptions.some(
      (plan) =>
        plan.remainingClassAllowance > 0 ||
        hasSpendableExtra(plan.allowanceAdjustments),
    ),
  );
  if (withClassLeft.length === 0) return [];
  const clientIds = [...new Set(withClassLeft.map(({ clientId }) => clientId))];
  const [taken, paused] = await Promise.all([
    prisma.booking.findMany({
      where: {
        clientId: { in: clientIds },
        state: BookingState.BOOKED,
        session: { startsAt: { lt: until } },
        NOT: {
          attendanceRecord: { is: { outcome: AttendanceOutcome.NO_SHOW } },
        },
      },
      orderBy: [{ session: { startsAt: 'asc' } }, { id: 'asc' }],
      select: {
        clientId: true,
        client: { select: { account: { select: { id: true } } } },
        session: { select: { startsAt: true } },
        attendanceRecord: { select: { outcome: true } },
      },
    }),
    clientsInHealthPause(prisma, clientIds, today),
  ]);
  const first = new Map<string, (typeof taken)[number]>();
  for (const booking of taken) {
    if (!first.has(booking.clientId)) first.set(booking.clientId, booking);
  }
  return [...first.values()].flatMap((booking) =>
    booking.client.account !== null &&
    booking.attendanceRecord !== null &&
    booking.session.startsAt >= since &&
    !paused.has(booking.clientId)
      ? [{ clientId: booking.clientId, accountId: booking.client.account.id }]
      : [],
  );
};

export const askAboutFirstClass = async (
  prisma: PrismaClient,
  occurredAt: Date,
  record: (send: LifecycleSend) => Promise<boolean>,
): Promise<{ sent: number }> => {
  const clients = await findClientsToAsk(prisma, boliviaDate(occurredAt));
  let sent = 0;
  await sweepEach(
    'first_class_question',
    clients,
    ({ clientId }) => clientId,
    async (client) => {
      const recorded = await record({
        ...client,
        milestone: 'day_2',
        notification: lifecycleNotification(client, 'day_2', occurredAt),
      });
      if (recorded) sent += 1;
    },
  );
  return { sent };
};
