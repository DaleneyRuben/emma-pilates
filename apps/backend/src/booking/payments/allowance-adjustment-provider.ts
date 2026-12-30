import type { Provider } from '@nestjs/common';
import { runIdempotent } from '../../database/run-idempotent';
import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import { recordAllowanceAdjustment } from './allowance-adjustments';
import {
  allowanceAdjustmentCommand,
  type AllowanceAdjustmentCommand,
} from './allowance-adjustment.controller';
import {
  AllowanceAdjustmentError,
  recordAdministratorAdjustment,
} from './record-allowance-adjustment';

// The Administrator's «Agregar clases» command; the store-review upkeep
// (AFT-039) tops up the reviewer's classes through the same one.
export const createAllowanceAdjustmentCommand =
  (
    prisma: PrismaClient,
    now: () => Date = () => new Date(),
  ): AllowanceAdjustmentCommand =>
  ({ idempotencyKey, ...command }, principal: AuthenticatedPrincipal) => {
    const work = (transaction: Prisma.TransactionClient) =>
      recordAdministratorAdjustment(command, {
        principal,
        now: now(),
        findSubscription: async (clientId) => {
          const active = await transaction.subscription.findFirst({
            where: {
              clientId,
              state: 'ACTIVE',
              endsOn: { gte: boliviaDate(now()) },
            },
            // The one in force, or the paid one that has not started.
            orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
            select: { id: true },
          });
          return active;
        },
        record: (input) =>
          recordAllowanceAdjustment(transaction, {
            ...input,
            author: {
              accountId: input.authorAccountId,
              role: 'ADMINISTRATOR',
            },
            correlationId: input.subscriptionId,
          }),
      });
    if (idempotencyKey === undefined) return prisma.$transaction(work);
    return runIdempotent(
      prisma,
      {
        accountId: principal.accountId,
        command: 'allowance_adjustment.record',
        idempotencyKey,
        request: command,
        now,
        onKeyReused: () =>
          new AllowanceAdjustmentError('idempotency_key_reused'),
      },
      work,
    );
  };

export const allowanceAdjustmentProvider = (prismaToken: symbol): Provider => ({
  provide: allowanceAdjustmentCommand,
  inject: [prismaToken],
  useFactory: (prisma: PrismaClient): AllowanceAdjustmentCommand =>
    createAllowanceAdjustmentCommand(prisma),
});
