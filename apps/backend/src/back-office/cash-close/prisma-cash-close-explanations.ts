import { randomUUID } from 'node:crypto';
import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { AuditActorKind, AuditOutcome } from '../../generated/prisma/enums';
import { auditActorOf } from '../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { BackOfficeError, databaseCause } from '../back-office-errors';
import { civilText } from '../prisma-audit';
import { runIdempotent } from '../prisma-idempotency';
import { requireCashCloser, requireCashRole } from './cash-close-access';
import {
  requireExplanation,
  type CashCloseExplanationReason,
} from './cash-close-explanation-rules';

export type CashCloseExplanationView = {
  id: string;
  reason: CashCloseExplanationReason;
  detail: string | null;
  explainedAt: Date;
  explainedByName: string;
};

const explanationSelect = {
  id: true,
  revision: true,
  reason: true,
  detail: true,
  explainedAt: true,
  explainedByAccount: { select: { staffMember: { select: { name: true } } } },
} satisfies Prisma.CashCloseExplanationSelect;

type ExplanationRow = Prisma.CashCloseExplanationGetPayload<{
  select: typeof explanationSelect;
}>;

// The latest revision is the one that counts; the earlier ones stay behind it.
export const latestExplanation = {
  orderBy: { revision: 'desc' },
  take: 1,
  select: explanationSelect,
} satisfies Prisma.CashClose$explanationsArgs;

export const toExplanationView = (
  row: ExplanationRow,
): CashCloseExplanationView => ({
  id: row.id,
  reason: row.reason as CashCloseExplanationReason,
  detail: row.detail,
  explainedAt: row.explainedAt,
  explainedByName: row.explainedByAccount.staffMember?.name ?? '',
});

// Two people answering at once read the same latest revision; the unique
// index lets one of them through.
const translate = (error: unknown): never => {
  if (error instanceof BackOfficeError) throw error;
  if (
    databaseCause(error).includes(
      'cash_close_explanations_cash_close_id_revision_key',
    )
  ) {
    throw new BackOfficeError('cash_close_explanation_changed');
  }
  throw error;
};

// 17B: what happened with a Cash Close that did not match. The close itself
// is never edited; correcting the answer adds a revision.
export const createPrismaCashCloseExplanations = (
  prisma: PrismaClient,
  dependencies: { now: () => Date },
) => ({
  explainCashClose: async (
    input: {
      cashCloseId: string;
      reason: CashCloseExplanationReason;
      detail: string | null;
      /** The answer on the screen when this one was given, or null. */
      replacesId: string | null;
    },
    principal: AuthenticatedPrincipal,
    idempotencyKey: string,
  ): Promise<CashCloseExplanationView> => {
    requireCashRole(principal);
    const response = await runIdempotent(
      prisma,
      {
        accountId: principal.accountId,
        command: 'explain_cash_close',
        idempotencyKey,
        request: {
          cashCloseId: input.cashCloseId,
          reason: input.reason,
          detail: input.detail,
          replacesId: input.replacesId,
        },
        now: dependencies.now,
      },
      async (transaction) => {
        const close = await transaction.cashClose.findUnique({
          where: { id: input.cashCloseId },
          select: {
            id: true,
            branchId: true,
            businessDate: true,
            expectedCentavos: true,
            countedCentavos: true,
            explanations: latestExplanation,
          },
        });
        if (close === null) throw new BackOfficeError('cash_close_not_found');
        requireCashCloser(principal, close.branchId);
        const answer = requireExplanation({
          reason: input.reason,
          detail: input.detail,
          differenceCentavos: close.countedCentavos - close.expectedCentavos,
        });
        const latest = close.explanations.at(0);
        if ((latest?.id ?? null) !== input.replacesId) {
          throw new BackOfficeError('cash_close_explanation_changed');
        }
        const now = dependencies.now();
        const created = await transaction.cashCloseExplanation.create({
          data: {
            cashCloseId: close.id,
            revision: (latest?.revision ?? 0) + 1,
            ...answer,
            explainedByAccountId: principal.accountId,
            explainedAt: now,
            createdAt: now,
          },
          select: explanationSelect,
        });
        const actor = auditActorOf(principal);
        await transaction.auditRecord.create({
          data: {
            actionCode: 'cash_close.explained',
            outcome: AuditOutcome.SUCCEEDED,
            actorKind: AuditActorKind.ACCOUNT,
            actorAccountId: actor.accountId,
            actorRole: actor.role,
            impersonationId: actor.impersonationId,
            targetType: 'cash_close',
            targetId: close.id,
            branchId: close.branchId,
            correlationId: randomUUID(),
            // Never the free text of «Otra cosa».
            metadata: {
              businessDate: civilText(close.businessDate),
              reason: created.reason,
              revision: created.revision,
            },
            occurredAt: now,
          },
        });
        const view = toExplanationView(created);
        return { ...view, explainedAt: view.explainedAt.toISOString() };
      },
    ).catch(translate);
    return { ...response, explainedAt: new Date(response.explainedAt) };
  },
});

export type CashCloseExplanations = ReturnType<
  typeof createPrismaCashCloseExplanations
>;
