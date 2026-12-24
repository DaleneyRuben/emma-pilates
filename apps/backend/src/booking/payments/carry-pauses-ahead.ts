import type { Prisma } from '../../generated/prisma/client';
import { PaymentMethod } from '../../generated/prisma/client';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { addCivilDays } from '../../time/bolivia-time';
import { pauseCarriedAction } from '../health-pause/absorbed-days';
import type { CivilRange } from '../studio-closures/closed-days';
import { readClosedDays } from '../studio-closures/read-closed-days';
import {
  loadLivePauses,
  pausesReached,
  takePauses,
  type LivePause,
} from './carry-pauses';

type Transaction = Prisma.TransactionClient;

type LastPlan = {
  id: string;
  paymentId: string;
  startsOn: Date;
  endsOn: Date;
};

const readLastPaidPlan = async (
  transaction: Transaction,
  clientId: string,
): Promise<LastPlan | null> => {
  const plan = await transaction.subscription.findFirst({
    where: {
      clientId,
      endedByVoid: false,
      payment: { method: { not: PaymentMethod.COURTESY } },
    },
    orderBy: [{ startsOn: 'desc' }, { createdAt: 'desc' }],
    select: { id: true, paymentId: true, startsOn: true, endsOn: true },
  });
  return plan === null || plan.paymentId === null
    ? null
    : { ...plan, paymentId: plan.paymentId };
};

/**
 * Her last paid plan and the pauses it may still reach: each starts after the
 * end a renewal left its own plan with, so its days count for no plan yet.
 */
export const readPausesAhead = async (
  transaction: Transaction,
  clientId: string,
  /** One that lay ahead and was just brought onto the plan it is on. */
  brought?: string,
): Promise<{ plan: LastPlan; pauses: LivePause[] } | null> => {
  const plan = await readLastPaidPlan(transaction, clientId);
  if (plan === null) return null;
  const pauses: LivePause[] = [];
  for (const pause of await loadLivePauses(transaction, {
    clientId,
    since: plan.startsOn,
    except: plan.id,
  })) {
    const own = await transaction.subscription.findUniqueOrThrow({
      where: { id: pause.subscriptionId },
      select: { endsOn: true },
    });
    if (pause.startsOn <= own.endsOn && pause.id !== brought) continue;
    const cut = await transaction.auditRecord.count({
      where: {
        actionCode: 'subscription.ended_early',
        targetId: pause.subscriptionId,
      },
    });
    const counted = await transaction.auditRecord.count({
      where: {
        actionCode: pauseCarriedAction,
        targetId: pause.id,
        correlationId: plan.paymentId,
      },
    });
    // Or a sale took it and was voided, or its plan had got its days back.
    const passed = await transaction.auditRecord.count({
      where: { actionCode: pauseCarriedAction, targetId: pause.id },
    });
    if (cut + passed > 0 && counted === 0) pauses.push(pause);
  }
  return pauses.length === 0 ? null : { plan, pauses };
};

/**
 * After something lengthened her plans: the last one takes the pauses it now
 * reaches, as a new plan does. `counted` says its end has their days already;
 * otherwise it answers the days it gained with them.
 */
export const carryPausesAhead = async (
  transaction: Transaction,
  input: {
    clientId: string;
    actor: AuditActor;
    now: Date;
    counted?: true;
    /** The end the counting began from, when any pause was counted. */
    countedFrom?: Date;
    brought?: string;
  },
): Promise<CivilRange | null> => {
  const ahead = await readPausesAhead(
    transaction,
    input.clientId,
    input.brought,
  );
  if (ahead === null) return null;
  const { plan, pauses } = ahead;
  const reached = pausesReached(
    { ...plan, endsOn: input.countedFrom ?? plan.endsOn },
    pauses,
    await readClosedDays(transaction),
  );
  if (reached.length === 0) return null;
  await takePauses(
    transaction,
    {
      clientId: input.clientId,
      paymentId: plan.paymentId,
      subscriptionId: plan.id,
      actor: input.actor,
      now: input.now,
    },
    reached.map((move) => ({
      ...move,
      ...(move.pause.id === input.brought ? { gaveNothing: true } : {}),
    })),
  );
  if (input.counted === true) return null;
  const { planEndsOn: endsOn } = reached.at(-1)!;
  await transaction.subscription.update({
    where: { id: plan.id },
    data: { endsOn },
  });
  return { startsOn: addCivilDays(plan.endsOn, 1), endsOn };
};
