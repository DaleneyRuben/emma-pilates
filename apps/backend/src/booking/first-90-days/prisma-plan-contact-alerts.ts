import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { realPlanSaleWhere } from '../payments/real-plan-sale';
import { clientsInHealthPause } from '../health-pause/live-pauses';
import { planAlertChanges, type PlanAlertReason } from './plan-contact-alerts';

const values = {
  plan_ends_within_5_days: 'PLAN_ENDS_WITHIN_5_DAYS',
  plan_expired_not_renewed: 'PLAN_EXPIRED_NOT_RENEWED',
} as const;
const names = {
  PLAN_ENDS_WITHIN_5_DAYS: 'plan_ends_within_5_days',
  PLAN_EXPIRED_NOT_RENEWED: 'plan_expired_not_renewed',
} as const;

const day = 24 * 60 * 60 * 1_000;

/** A real, unvoided Plan of a live Client (Guest Passes never count). */
export const realPlanWhere = {
  client: { deletedAt: null },
  payment: { is: { ...realPlanSaleWhere, state: { not: 'VOIDED' as const } } },
};

// Staff usability 4.1: the plan reasons of «Para contactar», swept with the
// first-90-days alerts.
export const sweepPlanContactAlerts = async (
  prisma: PrismaClient,
  instant: Date,
): Promise<{ opened: number; withdrawn: number }> => {
  const today = boliviaDate(instant);
  const latest = await prisma.subscription.groupBy({
    by: ['clientId'],
    where: realPlanWhere,
    _max: { endsOn: true },
    having: {
      endsOn: { _max: { gte: new Date(today.getTime() - 31 * day) } },
    },
  });
  if (latest.length === 0) return { opened: 0, withdrawn: 0 };
  const clientIds = latest.map((row) => row.clientId);
  const alerts = await prisma.contactAlert.findMany({
    where: {
      clientId: { in: clientIds },
      deletedAt: null,
      reason: { in: Object.values(values) },
    },
    select: { clientId: true, reason: true, openedAt: true, contactedAt: true },
  });

  const paused = await clientsInHealthPause(prisma, clientIds, today);

  const toOpen: { clientId: string; reason: PlanAlertReason }[] = [];
  const toWithdraw: { clientId: string; reason: PlanAlertReason }[] = [];
  for (const row of latest) {
    if (row._max.endsOn === null) continue;
    const own = alerts.filter((alert) => alert.clientId === row.clientId);
    const lastOpenedOn = (reason: PlanAlertReason): Date | null => {
      const opened = own
        .filter((alert) => names[alert.reason as keyof typeof names] === reason)
        .map((alert) => boliviaDate(alert.openedAt).getTime());
      return opened.length === 0 ? null : new Date(Math.max(...opened));
    };
    const changes = planAlertChanges(
      {
        latestEndsOn: row._max.endsOn,
        lastOpenedOn: {
          plan_ends_within_5_days: lastOpenedOn('plan_ends_within_5_days'),
          plan_expired_not_renewed: lastOpenedOn('plan_expired_not_renewed'),
        },
        open: own
          .filter((alert) => alert.contactedAt === null)
          .map((alert) => names[alert.reason as keyof typeof names]),
      },
      today,
    );
    for (const reason of paused.has(row.clientId) ? [] : changes.open) {
      toOpen.push({ clientId: row.clientId, reason });
    }
    for (const reason of changes.withdraw) {
      toWithdraw.push({ clientId: row.clientId, reason });
    }
  }

  let withdrawn = 0;
  for (const alert of toWithdraw) {
    const result = await prisma.contactAlert.updateMany({
      where: {
        clientId: alert.clientId,
        reason: values[alert.reason],
        contactedAt: null,
        deletedAt: null,
      },
      data: { deletedAt: instant },
    });
    withdrawn += result.count;
  }
  const { count } = await prisma.contactAlert.createMany({
    data: toOpen.map((alert) => ({
      clientId: alert.clientId,
      reason: values[alert.reason],
      openedAt: instant,
    })),
    skipDuplicates: true,
  });
  return { opened: count, withdrawn };
};
