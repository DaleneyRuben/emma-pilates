import type { Prisma } from '../../generated/prisma/client';
import { FreezeState } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { promoteWaitlistInTransaction } from '../commands/waitlist-promotion';
import { recordFreezeAudit } from '../health-pause/apply-health-pause-freezes';
import { writePlanDates } from '../health-pause/apply-health-pause-plans';
import { daysFrom } from '../health-pause/later-plans';
import {
  loadHealthPauseFacts,
  type LoadedHealthPause,
} from '../health-pause/load-health-pause';
import {
  planHealthPauseRemoval,
  type HealthPauseSale,
} from '../health-pause/plan-health-pause';
import { withoutHealthPause } from '../health-pause/without-health-pause';
import { cancelForFreeze } from './freeze-cancellations';

type Transaction = Prisma.TransactionClient;

// What a sale moved is read from its row, so the row says what is left of it.
const bringSalesBack = async (
  transaction: Transaction,
  freezeId: string,
  loaded: LoadedHealthPause,
  sales: readonly HealthPauseSale[],
): Promise<void> => {
  for (const sale of sales) {
    const days = daysFrom(loaded.saleStarts.get(sale.id)!, sale.startsOn);
    if (days === 0) continue;
    const key =
      sale.kind === 'payment'
        ? { paymentId: sale.id }
        : { purchaseIntentId: sale.id };
    // One sold while a health pause had the Freeze off has no row yet.
    const row = await transaction.freezeMove.findFirst({
      where: { freezeId, ...key },
      select: { id: true },
    });
    await (row === null
      ? transaction.freezeMove.create({ data: { freezeId, ...key, days } })
      : transaction.freezeMove.update({
          where: { id: row.id },
          data: { days: { increment: days } },
        }));
  }
};

/**
 * A voided sale ends its plan and the plan's approved Freeze with it (booking
 * ADR-0010): yesterday when it was running, and taken off when it had not
 * started. What comes after the plan comes back, but for the days already
 * paused. Called while the plan still counts, and after its health pauses.
 * Answers whether there was one.
 */
export const endFreezeOfVoidedPlan = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: {
    clientId: string;
    subscriptionId: string;
    actor: AuditActor;
    now: Date;
  },
): Promise<boolean> => {
  const { clientId, subscriptionId, actor, now } = input;
  const today = boliviaDate(now);
  const yesterday = addCivilDays(today, -1);
  // A plan has one at most (booking ADR-0010).
  const freeze = await transaction.freeze.findFirst({
    where: {
      subscriptionId,
      state: FreezeState.APPROVED,
      deletedAt: null,
      endsOn: { gte: today },
    },
    select: { id: true, startsOn: true, endsOn: true },
  });
  if (freeze === null) return false;
  const running = freeze.startsOn < today;
  const unused = running
    ? daysFrom(yesterday, freeze.endsOn)
    : daysFrom(freeze.startsOn, freeze.endsOn) + 1;

  const loaded = await loadHealthPauseFacts(transaction, {
    clientId,
    since: today,
    now,
    current: null,
  });
  const { planDates, sales } = withoutHealthPause(
    {
      ...loaded.facts,
      plans: loaded.facts.plans.map((plan) =>
        plan.id === subscriptionId
          ? { ...plan, endsOn: addCivilDays(plan.endsOn, -unused) }
          : plan,
      ),
      withdrawnFreezes: [freeze.id],
      withdrawnFreezeDays: new Map([[subscriptionId, unused]]),
    },
    subscriptionId,
    [],
  );
  await writePlanDates(transaction, loaded, planDates, now);
  await bringSalesBack(transaction, freeze.id, loaded, sales);
  const auditRecordId = await recordFreezeAudit(
    transaction,
    { id: freeze.id, subscriptionId },
    running ? 'freeze.shortened' : 'freeze.withdrawn',
    {
      pauseId: freeze.id,
      audit: actor,
      now,
      planEndsOn: addCivilDays(
        loaded.stored.get(subscriptionId)!.endsOn,
        -unused,
      ),
    },
  );
  await transaction.freeze.update({
    where: { id: freeze.id },
    data: running
      ? { endsOn: yesterday }
      : {
          state: FreezeState.WITHDRAWN,
          decidedByAccountId: actor.accountId,
          decidedAt: now,
          auditRecordId,
        },
  });

  // The void cancels the voided plan's own; a later plan that came back may
  // no longer reach a class booked in its last days.
  const uncovered = planHealthPauseRemoval({
    now,
    classes: loaded.facts.classes,
    plans: loaded.facts.plans.map((plan) => ({
      ...plan,
      ...planDates.get(plan.id),
    })),
  }).filter((item) => item.subscriptionId !== subscriptionId);
  await cancelForFreeze(transaction, {
    clientId,
    bookings: uncovered,
    decidedAt: now,
    decidedByAccountId: actor.accountId,
  });
  for (const sessionId of new Set(
    uncovered.map((item) => loaded.sessionOf.get(item.bookingId)!),
  )) {
    await promoteWaitlistInTransaction(transaction, sessionId, {
      now: () => now,
      recordNotification,
    });
  }
  return true;
};
