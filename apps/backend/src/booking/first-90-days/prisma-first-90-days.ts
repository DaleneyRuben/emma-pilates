import {
  readApprovedFreezes,
  readHealthPauses,
} from '../health-pause/live-pauses';
import { openContactAlerts } from './open-contact-alerts';
import { isPausedOn, withoutPausedDays } from './paused-days';
import { findClientAlertStates } from './prisma-client-alert-states';
import { sweepPlanContactAlerts } from './prisma-plan-contact-alerts';
import { boliviaDate, boliviaInstant } from '../../time/bolivia-time';
import { dateTriggeredPushInstant } from '../../notifications/date-triggered-push';
import { findReviewBranch } from './google-review';
import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { coveredPlan } from './covered-plan';
import { askAboutFirstClass } from './first-class-question';
import { LifecycleMilestone as PrismaLifecycleMilestone } from '../../generated/prisma/enums';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { LifecycleMilestone } from './first-90-days-milestones';
import {
  sendLifecycleMessages,
  type FirstRealPlan,
  type LifecycleSend,
} from './send-lifecycle-messages';
import { sweepContactAlerts } from './sweep-contact-alerts';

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

// Days paused, by a Freeze or for health, are not days of hers: nothing is sent on them, and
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
  const clientIds = plans.map((plan) => plan.clientId);
  const [pauses, freezes] = await Promise.all([
    readHealthPauses(prisma, clientIds),
    readApprovedFreezes(prisma, clientIds),
  ]);
  return plans.flatMap((plan) => {
    const own = [
      ...(pauses.get(plan.clientId) ?? []),
      ...(freezes.get(plan.clientId) ?? []),
    ];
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
