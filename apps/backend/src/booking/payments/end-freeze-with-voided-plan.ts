import type { Prisma } from '../../generated/prisma/client';
import { FreezeState } from '../../generated/prisma/client';
import { settleReviewNotices } from '../../notifications/prisma-notification-store';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { recordFreezeAudit } from '../health-pause/apply-health-pause-freezes';
import { writePlanDates } from '../health-pause/apply-health-pause-plans';
import {
  addOpenDays,
  noClosedDays,
  openDaysIn,
} from '../studio-closures/closed-days';
import { daysFrom } from '../health-pause/later-plans';
import {
  loadHealthPauseFacts,
  type LoadedHealthPause,
} from '../health-pause/load-health-pause';
import { type HealthPauseSale } from '../health-pause/plan-health-pause';
import { withoutHealthPause } from '../health-pause/without-health-pause';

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
  const loaded = await loadHealthPauseFacts(transaction, {
    clientId,
    since: today,
    now,
    current: null,
  });
  const closed = loaded.facts.closedDays ?? noClosedDays;
  const unused = openDaysIn(
    { startsOn: running ? today : freeze.startsOn, endsOn: freeze.endsOn },
    closed,
  );
  const { planDates, sales } = withoutHealthPause(
    {
      ...loaded.facts,
      plans: loaded.facts.plans.map((plan) =>
        plan.id === subscriptionId
          ? { ...plan, endsOn: addOpenDays(plan.endsOn, -unused, closed) }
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
      planEndsOn: addOpenDays(
        loaded.stored.get(subscriptionId)!.endsOn,
        -unused,
        closed,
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

  return true;
};

/** One she had only asked for goes with the plan: nobody can approve it. */
export const withdrawFreezeRequestOfVoidedPlan = async (
  transaction: Transaction,
  input: { subscriptionId: string; actor: AuditActor; now: Date },
): Promise<void> => {
  const { subscriptionId, actor, now } = input;
  const freeze = await transaction.freeze.findFirst({
    where: { subscriptionId, state: FreezeState.REQUESTED, deletedAt: null },
    select: { id: true },
  });
  if (freeze === null) return;
  await transaction.freeze.update({
    where: { id: freeze.id },
    data: {
      state: FreezeState.WITHDRAWN,
      decidedByAccountId: actor.accountId,
      decidedAt: now,
      auditRecordId: await recordFreezeAudit(
        transaction,
        { id: freeze.id, subscriptionId },
        'freeze.withdrawn',
        { pauseId: freeze.id, audit: actor, now },
      ),
    },
  });
  await settleReviewNotices(transaction, {
    businessEventKey: `freeze-requested:${freeze.id}`,
    settledAt: now,
  });
};
