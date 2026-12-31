import { Logger } from '@nestjs/common';
import { requireNoAttendanceInReview } from './attendance-review-gate';
import type { PrismaClient } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate, boliviaInstant } from '../../time/bolivia-time';
import {
  BackOfficeError,
  requireAdministrator,
  requirePayee,
  type BackOfficeActor,
} from '../back-office-errors';
import { recordBackOfficeAudit } from '../prisma-audit';
import { coordinatorPay, type CoordinatorNewClient } from './coordinator-pay';
import { redraftCoordinatorStatement } from './coordinator-statement-redraft';
import { isWholeMonth, monthPeriod, type PayPeriod } from './pay-period';
import {
  replaceDraft,
  withdrawStaleDrafts,
  type DraftMode,
} from './pay-statement-drafts';
import {
  approvableOn,
  evaluationClientOf,
  statementSelect,
  ofTrainer,
  notCoordinatorMonth,
  toOwnView,
  toView,
  type DraftLine,
} from './pay-statement-rows';
import {
  attachSalaryReceipt,
  requireSalaryReceipt,
} from './salary-receipt-attachment';
import { draftEvaluationStatements } from './evaluation-statements';
import { assistantPay } from './salaried-pay';
import type { SalariedMonthFacts } from './salaried-pay-facts';
import { salaryPaidNotice } from './salary-notices';
import { parsePayment } from './statement-payment';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { settleResolvedNotices } from '../../notifications/resolved-notices';
import { draftTrainerPeriods } from './trainer-period-drafts';
import {
  redraftOpenTrainerStatement,
  redraftTrainerStatement,
  type TrainerFactsOfPeriod,
} from './trainer-statement-redraft';
export type CoordinatorMonthFacts = {
  coordinators: {
    staffMemberId: string;
    baseCentavos: number | null;
    /** Her own, when she began within the month. */
    newClients?: CoordinatorNewClient[];
    renewalRatePercent?: number | null;
  }[];
  /** Had another Role all month: what it left drafted stays. */
  startedLater?: string[];
  newClients: CoordinatorNewClient[];
  renewalRatePercent: number | null;
  renewalTargetPercent: number;
};

const redraftLogger = new Logger('PayStatements');

const approvableFrom = (statement: {
  periodStart: Date;
  periodEnd: Date;
  evaluationId: string | null;
  staffMember: { role: string };
}): Date => boliviaInstant(approvableOn(statement), 0);

const windowOf = (query: { month: Date } | PayPeriod): PayPeriod =>
  'month' in query ? monthPeriod(query.month) : query;

// BKO-006: the worker drafts; the Administrator approves, which creates the
// Salary Payment. A Trainer reads only her own. Anyone else, including a
// Coordinator the Role does not wire yet, is denied. BKO-009 (ADR-0109): a
// Trainer's statement covers any period; the Coordinator's a whole month.
export const createPrismaPayStatements = (
  prisma: PrismaClient,
  dependencies: {
    now: () => Date;
    factsOfMonth: TrainerFactsOfPeriod;
    coordinatorFactsOfMonth?: (
      from: Date,
      until: Date,
    ) => Promise<CoordinatorMonthFacts>;
    // Owner, 2026-11-28: the Assistant's and the Nutritionist's months.
    salariedFactsOfMonth?: (
      from: Date,
      until: Date,
    ) => Promise<SalariedMonthFacts>;
    // The paid person's «Te pagamos tu sueldo» (owner, 2026-11-28).
    record?: NotificationRecorder;
  },
) => {
  // AFT-027: Trainers are drafted by their own periods and the Nutritionist
  // per Evaluation, whoever asks and for whichever window; the Coordinator
  // and the Assistant keep whole months.
  const draftPeriod = async (period: PayPeriod, mode: DraftMode) => {
    const now = dependencies.now();
    const trainers = await draftTrainerPeriods(prisma, {
      window: period,
      now,
      factsOfPeriod: dependencies.factsOfMonth,
    });
    let drafted = trainers.drafted;
    // The classes of who changed Role stay: no other pay takes their place.
    const current = new Set(trainers.kept);
    const draft = async (
      staffMemberId: string,
      pay: { lines: DraftLine[]; totalCentavos: number },
    ) => {
      if (trainers.kept.includes(staffMemberId)) return;
      current.add(staffMemberId);
      const outcome = await prisma
        .$transaction((transaction) =>
          replaceDraft(transaction, {
            staffMemberId,
            period,
            mode,
            lines: pay.lines,
            totalCentavos: pay.totalCentavos,
            now,
          }),
        )
        .catch((error: unknown) => {
          // The worker never fails on a race it would only lose again.
          if (
            mode === 'worker' &&
            error instanceof BackOfficeError &&
            error.code === 'pay_statement_period_overlaps'
          ) {
            return 'skipped' as const;
          }
          throw error;
        });
      if (outcome !== 'skipped') drafted += 1;
    };
    const coordinatorFacts =
      dependencies.coordinatorFactsOfMonth && isWholeMonth(period)
        ? await dependencies.coordinatorFactsOfMonth(period.from, period.until)
        : null;
    for (const coordinator of coordinatorFacts?.coordinators ?? []) {
      const pay = coordinatorPay({ ...coordinatorFacts!, ...coordinator });
      if (pay.lines.length === 0) continue;
      await draft(coordinator.staffMemberId, pay);
    }
    const salariedFacts =
      dependencies.salariedFactsOfMonth && isWholeMonth(period)
        ? await dependencies.salariedFactsOfMonth(period.from, period.until)
        : null;
    for (const assistant of salariedFacts?.assistants ?? []) {
      await draft(
        assistant.staffMemberId,
        assistantPay(assistant.monthlyCentavos),
      );
    }
    if (salariedFacts !== null) {
      drafted += (
        await draftEvaluationStatements(prisma, {
          window: period,
          keptClasses: trainers.kept,
          nutritionists: salariedFacts.nutritionists,
          now,
        })
      ).drafted;
    }
    for (const id of coordinatorFacts?.startedLater ?? []) current.add(id);
    await withdrawStaleDrafts(prisma, {
      period,
      current,
      roles: [
        ...(coordinatorFacts === null ? [] : (['COORDINATOR'] as const)),
        ...(salariedFacts === null ? [] : (['ASSISTANT'] as const)),
      ],
      now,
    });
    return { drafted };
  };

  return {
    // The hourly worker's whole month. It has no Account.
    draftMonth: (month: Date) => draftPeriod(monthPeriod(month), 'worker'),

    // The Administrator's day, week, range or month.
    draftPeriodAsAdministrator: async (
      period: PayPeriod,
      principal: AuthenticatedPrincipal,
    ) => {
      requireAdministrator(principal);
      return draftPeriod(period, 'administrator');
    },

    // Every statement the window touches. The Coordinator's whole month shows
    // only when the window is a whole month.
    listStatements: async (
      query: { month: Date } | PayPeriod,
      principal: AuthenticatedPrincipal,
    ) => {
      requireAdministrator(principal);
      const window = windowOf(query);
      const rows = await prisma.payStatement.findMany({
        where: {
          deletedAt: null,
          periodStart: { lt: window.until },
          periodEnd: { gt: window.from },
          ...(isWholeMonth(window) ? {} : notCoordinatorMonth),
        },
        orderBy: [{ staffMember: { name: 'asc' } }, { periodStart: 'asc' }],
        select: statementSelect,
      });
      return rows.map(toView);
    },

    listOwnStatements: async (principal: AuthenticatedPrincipal) => {
      const staffMemberId = requirePayee(principal);
      // Tester, round 4: a class that just ended counts at once, not at the
      // next hourly draft. Only her open statement of today, one Trainer.
      if (
        principal.identity.kind === 'staff' &&
        principal.identity.role === 'trainer'
      ) {
        const now = dependencies.now();
        // Review finding 3 (PR #447): the redraft is a courtesy the hourly
        // worker repeats, so its failure never fails her list.
        await redraftOpenTrainerStatement(prisma, {
          staffMemberId,
          day: boliviaDate(now),
          now,
          factsOfPeriod: dependencies.factsOfMonth,
        }).catch((error: unknown) => {
          redraftLogger.warn(
            `own statements redraft failed: ${error instanceof Error ? error.message : String(error)}`,
          );
        });
      }
      const rows = await prisma.payStatement.findMany({
        where: { staffMemberId, deletedAt: null },
        orderBy: { periodStart: 'desc' },
        select: statementSelect,
      });
      const today = boliviaDate(dependencies.now());
      return rows.map((row) => toOwnView(row, today));
    },

    // Owner, 2026-11-28: the amount and the day can differ from the
    // statement's total and today; the receipt stays required.
    approveStatement: async (
      input: {
        statementId: string;
        receiptImageAssetId?: string;
        amountCentavos?: number;
        paidOn?: string;
        /** The total on the payer's screen; older apps send none. */
        expectedTotalCentavos?: number;
      },
      principal: AuthenticatedPrincipal,
    ) => {
      const actor: BackOfficeActor = requireAdministrator(principal);
      const now = dependencies.now();
      const chosen = parsePayment(input, now);
      // Review finding 2 (PR #447): a Trainer's draft written before its
      // period ended has no line for a class that had not ended, and the
      // worker never redrafts a custom period. Redraft it first (in place,
      // never an approved one) so the gate below sees that class pending.
      const trainerDraft = await prisma.payStatement.findFirst({
        where: {
          id: input.statementId,
          deletedAt: null,
          state: 'DRAFT',
          ...ofTrainer,
        },
        select: { staffMemberId: true, periodStart: true, periodEnd: true },
      });
      if (trainerDraft !== null) {
        await redraftTrainerStatement(prisma, {
          staffMemberId: trainerDraft.staffMemberId,
          period: {
            from: trainerDraft.periodStart,
            until: trainerDraft.periodEnd,
          },
          now,
          factsOfPeriod: dependencies.factsOfMonth,
        });
      }
      await redraftCoordinatorStatement(prisma, {
        statementId: input.statementId,
        now,
        factsOfMonth: dependencies.coordinatorFactsOfMonth,
      });
      return prisma.$transaction(async (transaction) => {
        await transaction.$queryRaw`
          SELECT "id" FROM "back_office"."pay_statements"
           WHERE "id" = ${input.statementId}::uuid
           FOR UPDATE`;
        const statement = await transaction.payStatement.findFirst({
          where: { id: input.statementId, deletedAt: null },
          select: statementSelect,
        });
        if (statement === null) {
          throw new BackOfficeError('pay_statement_not_found');
        }
        if (statement.state === 'APPROVED') {
          // The same receipt again is a retry of this payment; another one
          // means a second Administrator paid her too (review, 2026-11-28).
          const paid = await transaction.salaryPayment.findUnique({
            where: { id: statement.salaryPaymentId ?? '' },
            select: { receiptImageAssetId: true },
          });
          if (
            paid !== null &&
            paid.receiptImageAssetId !== null &&
            paid.receiptImageAssetId === input.receiptImageAssetId
          ) {
            return toView(statement);
          }
          throw new BackOfficeError('pay_statement_already_paid');
        }
        if (now < approvableFrom(statement)) {
          throw new BackOfficeError('pay_statement_month_open');
        }
        await requireNoAttendanceInReview(transaction, statement);
        // Audit V03-04: a sale voided or an attendance corrected since then
        // moved the total, and the transfer was made for the one seen.
        if (
          input.expectedTotalCentavos !== undefined &&
          input.expectedTotalCentavos !== statement.totalCentavos
        ) {
          throw new BackOfficeError('pay_statement_total_changed');
        }
        // Finding 112: approving pays her, so it carries the transfer's photo.
        const receiptImageAssetId = requireSalaryReceipt(
          input.receiptImageAssetId,
        );
        await attachSalaryReceipt(transaction, actor, receiptImageAssetId, now);
        const paidOn = chosen.paidOn ?? boliviaDate(now);
        const amountCentavos = chosen.amountCentavos ?? statement.totalCentavos;
        const payment = await transaction.salaryPayment.create({
          data: {
            staffMemberId: statement.staffMemberId,
            amountCentavos,
            paidOn,
            receiptImageAssetId,
            recordedByAccountId: actor.accountId,
            createdAt: now,
            updatedAt: now,
          },
          select: { id: true },
        });
        const approved = await transaction.payStatement.update({
          where: { id: statement.id },
          data: {
            state: 'APPROVED',
            salaryPaymentId: payment.id,
            approvedByAccountId: actor.accountId,
            approvedAt: now,
            updatedAt: now,
          },
          select: statementSelect,
        });
        // One at a time from here on: the last two paid at once would each find
        // the other still to pay, and the notice would stay.
        await transaction.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('salary-notices'))`;
        await settleResolvedNotices(
          transaction,
          ['salaries_due', 'salary_held'],
          now,
        );
        await recordBackOfficeAudit(transaction, actor, {
          actionCode: 'pay_statement.approved',
          targetType: 'pay_statement',
          targetId: approved.id,
          branchId: null,
          metadata: {
            salaryPaymentId: payment.id,
            amountCentavos,
            totalCentavos: approved.totalCentavos,
            paidOn: paidOn.toISOString().slice(0, 10),
            receiptImageAssetId,
          },
          occurredAt: now,
        });
        const payee = await transaction.account.findFirst({
          where: { staffMemberId: statement.staffMemberId },
          select: { id: true },
        });
        if (payee !== null && dependencies.record !== undefined) {
          await dependencies.record(
            transaction,
            salaryPaidNotice({
              accountId: payee.id,
              salaryPaymentId: payment.id,
              amountCentavos,
              period: {
                from: statement.periodStart,
                until: statement.periodEnd,
              },
              evaluationClientName: evaluationClientOf(statement),
              occurredAt: now,
            }),
          );
        }
        return toView(approved);
      });
    },
  };
};

export type PayStatements = ReturnType<typeof createPrismaPayStatements>;
