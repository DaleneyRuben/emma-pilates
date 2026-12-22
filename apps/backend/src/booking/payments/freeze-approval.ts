import { randomUUID } from 'node:crypto';
import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  BookingCancellationCause,
  BookingState,
  FreezeState,
  StaffRole,
  WaitlistClosureReason,
} from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { promoteWaitlistInTransaction } from '../commands/waitlist-promotion';
import { restoreBookedClass } from '../commands/restore-class';
import { decideFreezeRequest } from './freeze';
import {
  decideFreezeMoves,
  nextPlanStartOf,
  refuseWhenNextPlanIsPaused,
  writeFreezeMoves,
} from './freeze-moves';
import { readLiveHealthPause } from '../health-pause/live-pauses';
import { PaymentRuleError } from './payment-errors';

type Transaction = Prisma.TransactionClient;

const day = 24 * 60 * 60 * 1_000;

// A Session occupies the Bolivia civil date of its start. Comparing against
// UTC midnight would cancel the previous evening's class in La Paz.
const sessionInside = (startsOn: Date, endsOn: Date) => ({
  startsAt: {
    gte: new Date(boliviaDate(startsOn).getTime() - day),
    lt: new Date(endsOn.getTime() + 2 * day),
  },
});

const onFreezeDate = (
  startsAt: Date,
  startsOn: Date,
  endsOn: Date,
): boolean => {
  const civil = boliviaDate(startsAt).getTime();
  return civil >= startsOn.getTime() && civil <= endsOn.getTime();
};

export const cancelBookingsInsideFreeze = async (
  transaction: Transaction,
  input: {
    subscriptionId: string;
    clientId: string;
    startsOn: Date;
    endsOn: Date;
    decidedAt: Date;
    decidedByAccountId: string;
  },
): Promise<number> => {
  const bookings = await transaction.booking.findMany({
    where: {
      subscriptionId: input.subscriptionId,
      clientId: input.clientId,
      state: BookingState.BOOKED,
      session: sessionInside(input.startsOn, input.endsOn),
    },
    select: { id: true, session: { select: { startsAt: true } } },
  });
  const inside = bookings.filter(
    (booking) =>
      onFreezeDate(booking.session.startsAt, input.startsOn, input.endsOn) &&
      booking.session.startsAt.getTime() > input.decidedAt.getTime(),
  );
  return cancelBookings(transaction, {
    ...input,
    bookings: inside.map((booking) => ({
      bookingId: booking.id,
      subscriptionId: input.subscriptionId,
    })),
  });
};

const cancelBookings = async (
  transaction: Transaction,
  input: {
    clientId: string;
    bookings: readonly { bookingId: string; subscriptionId: string }[];
    decidedAt: Date;
    decidedByAccountId: string;
  },
): Promise<number> => {
  const ids = input.bookings.map((booking) => booking.bookingId);
  if (ids.length === 0) return 0;
  // The state check requires cancelled_at >= created_at. The clock that
  // booked the class can sit after the clock that approves the Freeze.
  const cancelledAt = await cancellationInstant(transaction, {
    bookingIds: ids,
    decidedAt: input.decidedAt,
  });
  const cancelled = await transaction.booking.updateMany({
    where: {
      id: { in: ids },
      state: BookingState.BOOKED,
    },
    data: {
      state: BookingState.CANCELLED,
      cancelledAt,
      cancelledByAccountId: input.decidedByAccountId,
      cancellationCause: BookingCancellationCause.CLIENT_REQUEST,
    },
  });
  for (const booking of input.bookings) {
    await restoreBookedClass(transaction, {
      ...booking,
      clientId: input.clientId,
      now: input.decidedAt,
    });
  }
  return cancelled.count;
};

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
const cancellationInstant = async (
  transaction: Transaction,
  input: { bookingIds: string[]; decidedAt: Date },
): Promise<Date> => {
  const latest = await transaction.booking.aggregate({
    where: { id: { in: input.bookingIds } },
    _max: { createdAt: true },
  });
  return laterOf(input.decidedAt, latest._max.createdAt);
};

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
    actorAccountId: string;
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
        actorAccountId: input.actorAccountId,
        actorRole: StaffRole.ADMINISTRATOR,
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
    decidedAt: Date;
    recordNotification: NotificationRecorder;
  },
): Promise<void> => {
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
      'Este plan no se puede congelar.',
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
  const cancelledBookings = await cancelBookingsInsideFreeze(transaction, {
    subscriptionId: row.subscriptionId,
    clientId: row.clientId,
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    decidedAt: input.decidedAt,
    decidedByAccountId: input.decidedByAccountId,
  });
  const cancelledNextPlanBookings = await cancelBookings(transaction, {
    ...input,
    clientId: row.clientId,
    bookings: following.uncovered,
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
    actorAccountId: input.decidedByAccountId,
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
      ...(cancelledNextPlanBookings === 0 ? {} : { cancelledNextPlanBookings }),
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
      'Este congelamiento ya fue decidido.',
    );
  }
  const extended = await transaction.subscription.updateMany({
    where: { id: row.subscriptionId, endsOn: row.subscription.endsOn },
    data: { endsOn: decision.extendedEndsOn },
  });
  if (extended.count !== 1) {
    throw new PaymentRuleError(
      'freeze_already_decided',
      'Este congelamiento ya fue decidido.',
    );
  }
  await writeFreezeMoves(transaction, input.freezeId, following.moves);
  // Last, so the seats she leaves are offered with everything in place.
  const sessions = new Set(
    following.uncovered.map((item) =>
      following.loaded.sessionOf.get(item.bookingId)!,
    ),
  );
  for (const sessionId of sessions) {
    await promoteWaitlistInTransaction(transaction, sessionId, {
      now: () => input.decidedAt,
      recordNotification: input.recordNotification,
    });
  }
};

export const refuseFreeze = async (
  transaction: Transaction,
  input: {
    freezeId: string;
    decidedByAccountId: string;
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
    actorAccountId: input.decidedByAccountId,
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
      'Este congelamiento ya fue decidido.',
    );
  }
};
