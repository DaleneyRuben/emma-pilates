import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { randomUUID } from 'node:crypto';
import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  FreezeState,
  StaffRole,
  WaitlistClosureReason,
} from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { promoteWaitlistInTransaction } from '../commands/waitlist-promotion';
import { carryPausesAhead } from './carry-pauses-ahead';
import { moveSalesPastPauses } from './move-sales-past-pauses';
import type { ApprovedFreeze } from './decide-freeze';
import { decideFreezeRequest } from './freeze';
import {
  bookingsInsideFreeze,
  cancelForFreeze,
  onFreezeDate,
  sessionInside,
} from './freeze-cancellations';
import {
  decideFreezeMoves,
  nextPlanStartOf,
  refuseWhenNextPlanIsPaused,
  writeFreezeMoves,
} from './freeze-moves';
import { readClosedDays } from '../studio-closures/read-closed-days';
import { isPlanHeld } from './freeze-window';
import { readLiveHealthPause } from '../health-pause/live-pauses';
import { PaymentRuleError } from './payment-errors';

type Transaction = Prisma.TransactionClient;

// Closing is the same end state a cancelled Session uses. A Freeze is not a
// new waitlist reason, and a removed row would block nothing the queue needs.
export const closeWaitlistInsideFreeze = async (
  transaction: Transaction,
  input: {
    clientId: string;
    startsOn: Date;
    endsOn: Date;
    decidedAt: Date;
  },
): Promise<number> => {
  const entries = await transaction.waitlistEntry.findMany({
    where: {
      clientId: input.clientId,
      closedAt: null,
      session: sessionInside(input.startsOn, input.endsOn),
    },
    select: { id: true, session: { select: { startsAt: true } } },
  });
  const inside = entries.filter((entry) =>
    onFreezeDate(entry.session.startsAt, input.startsOn, input.endsOn),
  );
  if (inside.length === 0) return 0;
  const closedAt = await closureInstant(transaction, {
    entryIds: inside.map((entry) => entry.id),
    decidedAt: input.decidedAt,
  });
  const closed = await transaction.waitlistEntry.updateMany({
    where: { id: { in: inside.map((entry) => entry.id) }, closedAt: null },
    data: {
      closedAt,
      closureReason: WaitlistClosureReason.SESSION_CANCELLED,
    },
  });
  return closed.count;
};

// The row checks require the end instant to be at or after the row was
// written. A walk clock and the approval clock are not the same clock.
const closureInstant = async (
  transaction: Transaction,
  input: { entryIds: string[]; decidedAt: Date },
): Promise<Date> => {
  const latest = await transaction.waitlistEntry.aggregate({
    where: { id: { in: input.entryIds } },
    _max: { joinedAt: true },
  });
  return laterOf(input.decidedAt, latest._max.joinedAt);
};

const civilOf = (date: Date): string => date.toISOString().slice(0, 10);

const laterOf = (decidedAt: Date, writtenAt: Date | null): Date =>
  writtenAt !== null && writtenAt.getTime() > decidedAt.getTime()
    ? writtenAt
    : decidedAt;

const writeAudit = (
  transaction: Transaction,
  input: {
    actionCode: 'freeze.approved' | 'freeze.refused';
    freezeId: string;
    actor: AuditActor;
    occurredAt: Date;
    metadata: Prisma.InputJsonObject;
  },
) => {
  const id = randomUUID();
  return transaction.auditRecord
    .create({
      data: {
        id,
        actionCode: input.actionCode,
        outcome: AuditOutcome.SUCCEEDED,
        actorKind: AuditActorKind.ACCOUNT,
        actorAccountId: input.actor.accountId,
        actorRole: input.actor.role,
        impersonationId: input.actor.impersonationId,
        targetType: 'freeze',
        targetId: input.freezeId,
        correlationId: input.freezeId,
        occurredAt: input.occurredAt,
        metadata: input.metadata,
      },
    })
    .then(() => id);
};

// The row moves from REQUESTED only here, and only when the count is one.
// A second approval finds nothing to update, so it cannot extend again.
export const approveFreeze = async (
  transaction: Transaction,
  input: {
    freezeId: string;
    decidedByAccountId: string;
    actor: AuditActor;
    decidedAt: Date;
    recordNotification: NotificationRecorder;
  },
): Promise<ApprovedFreeze> => {
  const row = await transaction.freeze.findUniqueOrThrow({
    where: { id: input.freezeId },
    select: {
      subscriptionId: true,
      clientId: true,
      startsOn: true,
      endsOn: true,
      subscription: {
        select: { startsOn: true, endsOn: true, durationDaysSnapshot: true },
      },
    },
  });
  const decision = decideFreezeRequest({
    subscriptionId: row.subscriptionId,
    clientId: row.clientId,
    durationDays: row.subscription.durationDaysSnapshot,
    endsOn: row.subscription.endsOn,
    today: input.decidedAt,
    approving: true,
    startsOn: row.startsOn,
    endsOnRequest: row.endsOn,
    existingRequest: null,
    subscriptionStartsOn: row.subscription.startsOn,
    held: await isPlanHeld(transaction, row.subscriptionId),
    closedDays: await readClosedDays(transaction),
  });
  // A health pause withdraws every request; one sent at the same moment may
  // have outlived it.
  const inHealthPause = await readLiveHealthPause(transaction, {
    subscriptionId: row.subscriptionId,
    today: boliviaDate(input.decidedAt),
  });
  if (!decision.allowed || inHealthPause !== null) {
    throw new PaymentRuleError(
      decision.allowed ? 'freeze_not_allowed' : decision.code,
      'Este plan no se puede pausar.',
    );
  }
  // Read again here: she may have renewed while the request waited.
  const following = await decideFreezeMoves(transaction, {
    clientId: row.clientId,
    subscriptionId: row.subscriptionId,
    freeze: row,
    extendedEndsOn: decision.extendedEndsOn,
    now: input.decidedAt,
  });
  refuseWhenNextPlanIsPaused(following, row.subscriptionId);
  const bookings = [
    ...(await bookingsInsideFreeze(transaction, {
      ...row,
      now: input.decidedAt,
    })),
    ...following.uncovered,
  ];
  const cancelledBookings = await cancelForFreeze(transaction, {
    ...input,
    clientId: row.clientId,
    bookings,
  });
  const closedWaitlistEntries = await closeWaitlistInsideFreeze(transaction, {
    clientId: row.clientId,
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    decidedAt: input.decidedAt,
  });
  const auditRecordId = await writeAudit(transaction, {
    actionCode: 'freeze.approved',
    freezeId: input.freezeId,
    actor: input.actor,
    occurredAt: input.decidedAt,
    metadata: {
      subscriptionId: row.subscriptionId,
      frozenDays: decision.frozenDays,
      // Walkthrough finding 52: the history shows the ends of the decision,
      // even after the plan's end moves again.
      planEndsOn: civilOf(row.subscription.endsOn),
      planEndsOnAfter: civilOf(decision.extendedEndsOn),
      ...nextPlanStartOf(following),
      cancelledBookings,
      closedWaitlistEntries,
    },
  });
  const claimed = await transaction.freeze.updateMany({
    where: { id: input.freezeId, state: FreezeState.REQUESTED },
    data: {
      state: FreezeState.APPROVED,
      decidedByAccountId: input.decidedByAccountId,
      decidedAt: input.decidedAt,
      auditRecordId,
    },
  });
  if (claimed.count !== 1) {
    throw new PaymentRuleError(
      'freeze_already_decided',
      'Esta pausa ya fue decidida.',
    );
  }
  const extended = await transaction.subscription.updateMany({
    where: { id: row.subscriptionId, endsOn: row.subscription.endsOn },
    data: { endsOn: decision.extendedEndsOn },
  });
  if (extended.count !== 1) {
    throw new PaymentRuleError(
      'freeze_already_decided',
      'Esta pausa ya fue decidida.',
    );
  }
  await writeFreezeMoves(transaction, input.freezeId, following.moves);
  const gained = await carryPausesAhead(transaction, {
    clientId: row.clientId,
    actor: {
      accountId: input.decidedByAccountId,
      role: StaffRole.ADMINISTRATOR,
      impersonationId: null,
    },
    now: input.decidedAt,
  });
  await moveSalesPastPauses(transaction, {
    clientId: row.clientId,
    gained,
    cause: { freezeId: input.freezeId },
    now: input.decidedAt,
  });
  const { endsOn: planEndsOn } =
    await transaction.subscription.findUniqueOrThrow({
      where: { id: row.subscriptionId },
      select: { endsOn: true },
    });
  // Last, so the seats she leaves are offered with everything in place.
  const left = await transaction.booking.findMany({
    where: { id: { in: bookings.map(({ bookingId }) => bookingId) } },
    select: { sessionId: true },
  });
  const sessions = new Set(left.map(({ sessionId }) => sessionId));
  for (const sessionId of sessions) {
    await promoteWaitlistInTransaction(transaction, sessionId, {
      now: () => input.decidedAt,
      recordNotification: input.recordNotification,
    });
  }
  return { cancelled: cancelledBookings, planEndsOn };
};

export const refuseFreeze = async (
  transaction: Transaction,
  input: {
    freezeId: string;
    decidedByAccountId: string;
    actor: AuditActor;
    decidedAt: Date;
    refusalReason: string | null;
  },
): Promise<void> => {
  const row = await transaction.freeze.findUniqueOrThrow({
    where: { id: input.freezeId },
    select: {
      subscriptionId: true,
      subscription: { select: { endsOn: true } },
    },
  });
  const auditRecordId = await writeAudit(transaction, {
    actionCode: 'freeze.refused',
    freezeId: input.freezeId,
    actor: input.actor,
    occurredAt: input.decidedAt,
    metadata: {
      subscriptionId: row.subscriptionId,
      planEndsOn: civilOf(row.subscription.endsOn),
      ...(input.refusalReason === null
        ? {}
        : { refusalReason: input.refusalReason }),
    },
  });
  const claimed = await transaction.freeze.updateMany({
    where: { id: input.freezeId, state: FreezeState.REQUESTED },
    data: {
      state: FreezeState.REFUSED,
      decidedByAccountId: input.decidedByAccountId,
      decidedAt: input.decidedAt,
      refusalReason: input.refusalReason,
      auditRecordId,
    },
  });
  if (claimed.count !== 1) {
    throw new PaymentRuleError(
      'freeze_already_decided',
      'Esta pausa ya fue decidida.',
    );
  }
};
