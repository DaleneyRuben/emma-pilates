import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { runIdempotent } from '../prisma-idempotency';
import type { EquipmentIssueView } from './equipment-records';

/**
 * ADR-0060: a report sent again after a lost answer is the one already saved,
 * so its damage and its notice count once. An older app sends no key.
 */
export const reportOnce = async (
  prisma: PrismaClient,
  request: {
    principal: AuthenticatedPrincipal;
    command: string;
    key: string | undefined;
    input: unknown;
    now: () => Date;
  },
  work: (transaction: Prisma.TransactionClient) => Promise<EquipmentIssueView>,
): Promise<EquipmentIssueView> => {
  if (request.key === undefined) return prisma.$transaction(work);
  const saved = await runIdempotent(
    prisma,
    {
      accountId: request.principal.accountId,
      command: request.command,
      idempotencyKey: request.key,
      request: request.input,
      now: request.now,
    },
    async (transaction) => {
      const { reportedAt, ...issue } = await work(transaction);
      // A fault just reported is open: it has no resolution to keep.
      return {
        ...issue,
        resolvedAt: null,
        reportedAt: reportedAt.toISOString(),
      };
    },
  );
  return { ...saved, reportedAt: new Date(saved.reportedAt) };
};
