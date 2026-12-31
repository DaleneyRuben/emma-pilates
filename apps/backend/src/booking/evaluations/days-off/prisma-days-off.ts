import type { PrismaClient } from '../../../generated/prisma/client';
import { retrySerializable } from '../../../database/retry-serializable';
import type { NotificationRecorder } from '../../../notifications/prisma-notification-store';
import { settleResolvedNotices } from '../../../notifications/resolved-notices';
import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../../time/bolivia-time';
import { AdministrationError } from '../../administration/administration-errors';
import { runsOperations } from '../../staff-access';
import { dayOffDecidedNotice, dayOffRequestedNotice } from './day-off-notices';
import {
  approvalStep,
  decisionAllowed,
  endAllowed,
  parseDayOffRequest,
  stateOnRequest,
  type DayOffState,
} from './day-off-rules';
import { bookedEvaluationsIn, withdrawFreeSlots } from './day-off-slots';

export type DayOffView = {
  dayOffId: string;
  nutritionistStaffMemberId: string;
  nutritionistName: string;
  startsOn: Date;
  endsOn: Date;
  reason: string;
  state: DayOffState;
  bookedEvaluations: number;
  rejectionReason: string | null;
  decidedAt: Date | null;
};

type Transaction = Parameters<Parameters<PrismaClient['$transaction']>[0]>[0];

const select = {
  id: true,
  nutritionistStaffMemberId: true,
  nutritionist: { select: { name: true, account: { select: { id: true } } } },
  startsOn: true,
  endsOn: true,
  reason: true,
  state: true,
  rejectionReason: true,
  decidedAt: true,
  endedAt: true,
} as const;

const stateOf = (value: string): DayOffState =>
  value === 'approved' || value === 'rejected' ? value : 'pending';

// Staff usability 2.1 (owner, 2026-12-05/09): «Días libres». Approving one
// with Evaluations cancels them through the studio's own cancellation, in the
// transaction of the decision: a failure leaves it waiting, with nobody told,
// instead of approved with Clients still booked (audit V05-25).
export const createPrismaDaysOff = (
  prisma: PrismaClient,
  dependencies: {
    now?: () => Date;
    recordNotification: NotificationRecorder;
    cancelEvaluation: (
      transaction: Transaction,
      evaluationId: string,
      principal: AuthenticatedPrincipal,
      now: Date,
    ) => Promise<void>;
  },
) => {
  const now = dependencies.now ?? (() => new Date());
  const serializable = <Result>(
    work: (transaction: Transaction) => Promise<Result>,
  ) =>
    retrySerializable(() =>
      prisma.$transaction(work, { isolationLevel: 'Serializable' }),
    );

  const viewOf = async (
    transaction: Transaction | PrismaClient,
    row: {
      id: string;
      nutritionistStaffMemberId: string;
      nutritionist: { name: string };
      startsOn: Date;
      endsOn: Date;
      reason: string;
      state: string;
      rejectionReason: string | null;
      decidedAt: Date | null;
    },
    instant: Date,
  ): Promise<DayOffView> => ({
    dayOffId: row.id,
    nutritionistStaffMemberId: row.nutritionistStaffMemberId,
    nutritionistName: row.nutritionist.name,
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    reason: row.reason,
    state: stateOf(row.state),
    bookedEvaluations: (await bookedEvaluationsIn(transaction, row, instant))
      .length,
    rejectionReason: row.rejectionReason,
    decidedAt: row.decidedAt,
  });

  const locked = async (transaction: Transaction, dayOffId: string) => {
    await transaction.$queryRaw`
      SELECT id FROM booking.nutritionist_days_off
       WHERE id = ${dayOffId}::uuid FOR UPDATE`;
    const row = await transaction.nutritionistDayOff.findUnique({
      where: { id: dayOffId },
      select,
    });
    if (row === null) throw new AdministrationError('day_off_not_found');
    return row;
  };

  const operationsAccounts = (transaction: Transaction) =>
    transaction.account.findMany({
      where: {
        activatedAt: { not: null },
        disabledAt: null,
        deletedAt: null,
        staffMember: {
          role: { in: ['ADMINISTRATOR', 'COORDINATOR'] },
          deletedAt: null,
        },
      },
      select: { id: true },
    });

  const cancelBooked = async (
    transaction: Transaction,
    scope: Parameters<typeof bookedEvaluationsIn>[1],
    principal: AuthenticatedPrincipal,
    instant: Date,
  ): Promise<void> => {
    const ids = await bookedEvaluationsIn(transaction, scope, instant);
    for (const evaluationId of ids) {
      // One already started stays: the studio sorts it out with the Client.
      await dependencies
        .cancelEvaluation(transaction, evaluationId, principal, instant)
        .catch((error: unknown) => {
          if ((error as { code?: string }).code === 'evaluation_started')
            return;
          throw error;
        });
    }
  };

  return {
    request: (
      input: { startsOn?: unknown; endsOn?: unknown; reason?: unknown },
      principal: AuthenticatedPrincipal,
    ): Promise<DayOffView> => {
      const { identity } = principal;
      if (identity.kind !== 'staff' || identity.role !== 'nutritionist') {
        return Promise.reject(
          new AdministrationError('administration_access_denied'),
        );
      }
      const instant = now();
      const range = parseDayOffRequest(input, boliviaDate(instant));
      return serializable(async (transaction) => {
        const nutritionistStaffMemberId = identity.staffMemberId;
        const overlapping = await transaction.nutritionistDayOff.findFirst({
          where: {
            nutritionistStaffMemberId,
            endedAt: null,
            state: { in: ['pending', 'approved'] },
            startsOn: { lte: range.endsOn },
            endsOn: { gte: range.startsOn },
          },
          select: { id: true },
        });
        if (overlapping !== null) {
          throw new AdministrationError('day_off_overlaps');
        }
        const scope = { nutritionistStaffMemberId, ...range };
        const booked = await bookedEvaluationsIn(transaction, scope, instant);
        const state = stateOnRequest(booked.length);
        const row = await transaction.nutritionistDayOff.create({
          data: {
            ...scope,
            state,
            requestedByAccountId: principal.accountId,
            decidedAt: state === 'approved' ? instant : null,
          },
          select,
        });
        if (state === 'approved') {
          await withdrawFreeSlots(transaction, scope, instant);
        } else {
          for (const account of await operationsAccounts(transaction)) {
            await dependencies.recordNotification(
              transaction,
              dayOffRequestedNotice({
                accountId: account.id,
                dayOffId: row.id,
                nutritionistName: row.nutritionist.name,
                startsOn: row.startsOn,
                endsOn: row.endsOn,
                bookedEvaluations: booked.length,
                occurredAt: instant,
              }),
            );
          }
        }
        return viewOf(transaction, row, instant);
      });
    },

    listOwn: async (principal: AuthenticatedPrincipal) => {
      const { identity } = principal;
      if (identity.kind !== 'staff' || identity.role !== 'nutritionist') {
        throw new AdministrationError('administration_access_denied');
      }
      const instant = now();
      const rows = await prisma.nutritionistDayOff.findMany({
        where: {
          nutritionistStaffMemberId: identity.staffMemberId,
          endedAt: null,
          endsOn: { gte: boliviaDate(instant) },
        },
        orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
        select,
      });
      return Promise.all(rows.map((row) => viewOf(prisma, row, instant)));
    },

    // The requests waiting first, then the coming approved days off, then the
    // rejected ones so a request just decided still opens (tester BUG9); the
    // tiles count only the pending ones.
    listForOperations: async (principal: AuthenticatedPrincipal) => {
      if (!runsOperations(principal)) {
        throw new AdministrationError('administration_access_denied');
      }
      const instant = now();
      const rows = await prisma.nutritionistDayOff.findMany({
        where: {
          endedAt: null,
          endsOn: { gte: boliviaDate(instant) },
          state: { in: ['pending', 'approved', 'rejected'] },
        },
        orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
        select,
      });
      const views = await Promise.all(
        rows.map((row) => viewOf(prisma, row, instant)),
      );
      return (['pending', 'approved', 'rejected'] as const).flatMap((state) =>
        views.filter((view) => view.state === state),
      );
    },

    approve: async (dayOffId: string, principal: AuthenticatedPrincipal) => {
      const instant = now();
      await serializable(async (transaction) => {
        const row = await locked(transaction, dayOffId);
        const step = approvalStep(principal, stateOf(row.state));
        if (row.endedAt !== null) throw new AdministrationError('day_off_over');
        if (step === 'resume') {
          await cancelBooked(transaction, row, principal, instant);
          await withdrawFreeSlots(transaction, row, instant);
          return;
        }
        await transaction.nutritionistDayOff.update({
          where: { id: row.id },
          data: {
            state: 'approved',
            decidedByAccountId: principal.accountId,
            decidedAt: instant,
          },
        });
        await settleResolvedNotices(
          transaction,
          ['day_off_requested'],
          instant,
        );
        await cancelBooked(transaction, row, principal, instant);
        // After the cancellations, which hand their slots back.
        await withdrawFreeSlots(transaction, row, instant);
        if (row.nutritionist.account !== null) {
          await dependencies.recordNotification(
            transaction,
            dayOffDecidedNotice({
              accountId: row.nutritionist.account.id,
              dayOffId: row.id,
              approved: true,
              startsOn: row.startsOn,
              endsOn: row.endsOn,
              rejectionReason: null,
              occurredAt: instant,
            }),
          );
        }
      });
    },

    reject: (
      dayOffId: string,
      reason: unknown,
      principal: AuthenticatedPrincipal,
    ) => {
      const text = typeof reason === 'string' ? reason.trim() : '';
      if (text.length < 1 || text.length > 300) {
        return Promise.reject(new AdministrationError('day_off_invalid'));
      }
      const instant = now();
      return serializable(async (transaction) => {
        const row = await locked(transaction, dayOffId);
        decisionAllowed(principal, stateOf(row.state));
        await transaction.nutritionistDayOff.update({
          where: { id: row.id },
          data: {
            state: 'rejected',
            decidedByAccountId: principal.accountId,
            decidedAt: instant,
            rejectionReason: text,
          },
        });
        await settleResolvedNotices(
          transaction,
          ['day_off_requested'],
          instant,
        );
        if (row.nutritionist.account !== null) {
          await dependencies.recordNotification(
            transaction,
            dayOffDecidedNotice({
              accountId: row.nutritionist.account.id,
              dayOffId: row.id,
              approved: false,
              startsOn: row.startsOn,
              endsOn: row.endsOn,
              rejectionReason: text,
              occurredAt: instant,
            }),
          );
        }
      });
    },

    end: (dayOffId: string, principal: AuthenticatedPrincipal) => {
      const { identity } = principal;
      if (identity.kind !== 'staff' || identity.role !== 'nutritionist') {
        return Promise.reject(
          new AdministrationError('administration_access_denied'),
        );
      }
      const instant = now();
      return serializable(async (transaction) => {
        const row = await locked(transaction, dayOffId);
        const dayOff = { ...row, state: stateOf(row.state) };
        if (!endAllowed(principal, dayOff, boliviaDate(instant))) return;
        await transaction.nutritionistDayOff.update({
          where: { id: row.id },
          data: { endedAt: instant, endedByAccountId: principal.accountId },
        });
        await settleResolvedNotices(
          transaction,
          ['day_off_requested'],
          instant,
        );
      });
    },
  };
};

export type DaysOff = ReturnType<typeof createPrismaDaysOff>;
