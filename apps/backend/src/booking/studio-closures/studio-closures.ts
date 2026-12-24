import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { AuditActorKind, AuditOutcome } from '../../generated/prisma/client';
import type { NotificationsRecorder } from '../../notifications/prisma-notification-store';
import { auditActorOf } from '../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { cancelSessionQuietly } from '../commands/execute-session-cancellation';
import { PaymentRuleError } from '../payments/payment-errors';
import { withSaleIdempotency } from '../payments/sale-idempotency';
import { createSaleTransaction } from '../payments/sale-transactions';
import { holderOf } from '../sessions/class-notices';
import { daysOf, noClosedDays, type CivilRange } from './closed-days';
import {
  countAgenda,
  evaluationsToCancel,
  sessionsToCancel,
  withdrawSlotsOfBranch,
  type BranchClosure,
} from './closure-agenda';
import {
  closureMessage,
  closureNotice,
  closureNutritionistNotice,
  closureTitle,
  closureTrainerNotice,
} from './closure-notices';
import {
  addGainedDays,
  createPeopleToTell,
  isToldOfClosure,
  readCancelledEvaluation,
  readUnreached,
  type PeopleToTell,
} from './closure-people';
import {
  decideClosureOfPlans,
  plansGainingDays,
  writeClosureOfPlans,
} from './closure-plans';
import { assertClosureDates, closureReasonOf } from './closure-rules';
import { StudioClosureError } from './studio-closure-errors';
import type {
  ClosureReason,
  StudioClosureDto,
  StudioClosurePreviewDto,
} from './studio-closure.dto';

type Transaction = Prisma.TransactionClient;

export type ClosureDates = CivilRange;

export type CloseStudioCommand = BranchClosure & {
  reason: ClosureReason;
  customReason: string | null;
  addsDays: boolean;
  requestKey: string;
};

/** «Cerrar días»: what closing would do, and closing. */
export type StudioClosures = {
  preview(
    query: BranchClosure,
    principal: AuthenticatedPrincipal,
  ): Promise<StudioClosurePreviewDto>;
  close(
    command: CloseStudioCommand,
    principal: AuthenticatedPrincipal,
  ): Promise<StudioClosureDto>;
};

type Dependencies = {
  now: () => Date;
  recordNotifications: NotificationsRecorder;
  /** Cancels one Evaluation, with its own notice, inside the transaction. */
  cancelEvaluation(
    transaction: Transaction,
    evaluationId: string,
    principal: AuthenticatedPrincipal,
    now: Date,
  ): Promise<void>;
};

/** What a repeated request is answered with: it keeps no name and no phone. */
type StoredClosure = Omit<StudioClosureDto, 'unreachedClients'> & {
  told: { clientId: string; message: string }[];
};

// It writes a row for every Client with a Plan, longer than a sale takes.
const closureMilliseconds = 60_000;

const civil = (day: Date): string => day.toISOString().slice(0, 10);

// Only the Administrator (owner, 2026-12-23), though the Coordinator may
// cancel one class: this one moves every Plan and cannot be undone.
const assertAccess = ({ identity }: AuthenticatedPrincipal): void => {
  if (identity.kind !== 'staff' || identity.role !== 'administrator') {
    throw new StudioClosureError('studio_closure_access_denied');
  }
};

const readOpenBranch = async (
  transaction: Transaction,
  closure: BranchClosure,
): Promise<{ closedAlready: boolean; anotherBranchOpen: boolean }> => {
  const branches = await transaction.branch.findMany({
    where: { archivedAt: null },
    select: {
      id: true,
      studioClosures: {
        where: {
          startsOn: { lte: closure.endsOn },
          endsOn: { gte: closure.startsOn },
        },
        select: { startsOn: true, endsOn: true },
      },
    },
  });
  const isClosed = ({ studioClosures }: (typeof branches)[number]) => {
    const closed = new Set(studioClosures.flatMap(daysOf));
    return daysOf(closure).every((day) => closed.has(day));
  };
  const branch = branches.find(({ id }) => id === closure.branchId);
  if (branch === undefined) {
    throw new StudioClosureError('studio_closure_branch_not_found');
  }
  return {
    closedAlready: isClosed(branch),
    anotherBranchOpen: branches.some(
      (other) => other !== branch && !isClosed(other),
    ),
  };
};

const cancelAgenda = async (
  transaction: Transaction,
  closure: BranchClosure,
  people: PeopleToTell,
  context: {
    dependencies: Dependencies;
    principal: AuthenticatedPrincipal;
    now: Date;
  },
) => {
  const { dependencies, principal, now } = context;
  const trainers = new Map<string, number>();
  const sessionIds = await sessionsToCancel(transaction, closure, now);
  let returnedBookings = 0;
  for (const sessionId of sessionIds) {
    const session = await cancelSessionQuietly(
      transaction,
      {
        sessionId,
        cancelledByAccountId: principal.accountId,
        audit: auditActorOf(principal),
      },
      now,
    );
    returnedBookings += session.bookings.length;
    for (const { clientId, subscription } of session.bookings) {
      const person = people.of(clientId);
      if (holderOf(subscription) === 'guest_pass') person.guestClass = true;
      else person.classes += 1;
    }
    for (const { clientId } of session.waitlistEntries) {
      people.of(clientId).waiting = true;
    }
    const trainer = session.trainer.account?.id;
    if (trainer !== undefined) {
      trainers.set(trainer, (trainers.get(trainer) ?? 0) + 1);
    }
  }
  const nutritionists = new Map<string, number>();
  const evaluationIds = await evaluationsToCancel(transaction, closure, now);
  for (const evaluationId of evaluationIds) {
    await dependencies.cancelEvaluation(
      transaction,
      evaluationId,
      principal,
      now,
    );
    const { clientId, text, nutritionistAccountId } =
      await readCancelledEvaluation(transaction, evaluationId);
    people.of(clientId).evaluations.push(text);
    if (nutritionistAccountId !== undefined) {
      nutritionists.set(
        nutritionistAccountId,
        (nutritionists.get(nutritionistAccountId) ?? 0) + 1,
      );
    }
  }
  await withdrawSlotsOfBranch(transaction, closure, now);
  return {
    trainers,
    nutritionists,
    cancelledClasses: sessionIds.length,
    returnedBookings,
    cancelledEvaluations: evaluationIds.length,
  };
};

const closeDays = async (
  transaction: Transaction,
  command: CloseStudioCommand,
  principal: AuthenticatedPrincipal,
  dependencies: Dependencies,
): Promise<StoredClosure> => {
  const now = dependencies.now();
  const { closedAlready } = await readOpenBranch(transaction, command);
  const plans = command.addsDays
    ? await decideClosureOfPlans(transaction, command, now)
    : { daysToAdd: 0, clients: [], closedBefore: noClosedDays };
  if (closedAlready && plans.daysToAdd === 0) {
    throw new StudioClosureError('studio_closure_already_closed');
  }
  const { branchId, startsOn, endsOn, reason, customReason } = command;
  const closure = await transaction.studioClosure.create({
    data: {
      branchId,
      startsOn,
      endsOn,
      reason,
      customReason,
      addsDays: command.addsDays,
      requestKey: command.requestKey,
      closedByAccountId: principal.accountId,
      createdAt: now,
    },
    select: { id: true },
  });
  const people = createPeopleToTell();
  const { trainers, nutritionists, ...counts } = await cancelAgenda(
    transaction,
    command,
    people,
    { dependencies, principal, now },
  );
  await writeClosureOfPlans(
    transaction,
    closure.id,
    plans,
    auditActorOf(principal),
    now,
  );
  await addGainedDays(transaction, people, plans);

  const told = people.all();
  const announced = { ...command, id: closure.id };
  const accounts = await transaction.client.findMany({
    where: { id: { in: told.map(({ clientId }) => clientId) } },
    select: { id: true, account: { select: { id: true } } },
  });
  const accountOf = new Map(
    accounts.map(({ id, account }) => [id, account?.id]),
  );
  await dependencies.recordNotifications(transaction, [
    ...told.filter(isToldOfClosure).flatMap((person) => {
      const accountId = accountOf.get(person.clientId);
      return accountId === undefined
        ? []
        : [closureNotice(announced, { ...person, accountId }, now)];
    }),
    ...[...trainers].map(([accountId, classes]) =>
      closureTrainerNotice(announced, { accountId, classes }, now),
    ),
    ...[...nutritionists].map(([accountId, evaluations]) =>
      closureNutritionistNotice(announced, { accountId, evaluations }, now),
    ),
  ]);

  const result = {
    id: closure.id,
    startsOn: civil(startsOn),
    endsOn: civil(endsOn),
    ...counts,
    daysAdded: plans.daysToAdd,
    plansGainingDays: plansGainingDays(plans),
  };
  const actor = auditActorOf(principal);
  await transaction.auditRecord.create({
    data: {
      actionCode: 'studio.days_closed',
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.ACCOUNT,
      actorAccountId: actor.accountId,
      actorRole: actor.role,
      impersonationId: actor.impersonationId,
      targetType: 'studio_closure',
      targetId: closure.id,
      branchId,
      correlationId: closure.id,
      occurredAt: now,
      metadata: { ...result, reason, addsDays: command.addsDays },
    },
  });
  return {
    ...result,
    told: told.map((person) => ({
      clientId: person.clientId,
      message: [
        ...(isToldOfClosure(person)
          ? [`${closureTitle(command)}. ${closureMessage(command, person)}`]
          : []),
        ...person.evaluations,
      ].join(' '),
    })),
  };
};

export const createStudioClosures = (
  prisma: PrismaClient,
  dependencies: Dependencies,
): StudioClosures => {
  // Behind the sales' lock: a Plan sold meanwhile sees the closure or is seen
  // by it, never neither.
  const inTurn = createSaleTransaction(prisma, {
    timeout: closureMilliseconds,
  });
  return {
    preview: async (closure, principal) => {
      assertAccess(principal);
      const now = dependencies.now();
      assertClosureDates(closure, now);
      return prisma.$transaction(
        async (transaction) => {
          const { closedAlready, anotherBranchOpen } = await readOpenBranch(
            transaction,
            closure,
          );
          const plans = await decideClosureOfPlans(transaction, closure, now);
          if (closedAlready && plans.daysToAdd === 0) {
            throw new StudioClosureError('studio_closure_already_closed');
          }
          return {
            closedDays: daysOf(closure).length,
            ...(await countAgenda(transaction, closure, now)),
            daysToAdd: plans.daysToAdd,
            plansGainingDays: plansGainingDays(plans),
            anotherBranchOpen,
          };
        },
        { isolationLevel: 'RepeatableRead', timeout: closureMilliseconds },
      );
    },
    close: async (given, principal) => {
      assertAccess(principal);
      const command = {
        ...given,
        customReason: closureReasonOf(given.reason, given.customReason),
      };
      const { requestKey, ...request } = command;
      try {
        return await inTurn(async (transaction) => {
          const { told, ...result } = await withSaleIdempotency(
            transaction,
            {
              accountId: principal.accountId,
              command: 'close_studio',
              idempotencyKey: requestKey,
              request,
            },
            dependencies.now,
            () => {
              assertClosureDates(command, dependencies.now());
              return closeDays(transaction, command, principal, dependencies);
            },
          );
          return {
            ...result,
            unreachedClients: await readUnreached(
              transaction,
              told,
              dependencies.now(),
            ),
          };
        });
      } catch (error) {
        if (
          error instanceof PaymentRuleError &&
          error.code === 'idempotency_key_reused'
        ) {
          throw new StudioClosureError('idempotency_key_reused');
        }
        throw error;
      }
    },
  };
};
