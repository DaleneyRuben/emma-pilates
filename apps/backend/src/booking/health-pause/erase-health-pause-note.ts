import type { Prisma } from '../../generated/prisma/client';
import { AuditActorKind, AuditOutcome } from '../../generated/prisma/client';
import { pauseAuditAction } from './pause-audit-action';
import { withItsHalves } from './pause-halves';
import type { Actor } from './settle-health-pause';

type Transaction = Prisma.TransactionClient;

const civil = (date: Date): string => date.toISOString().slice(0, 10);

/**
 * A pause taken off before its first day takes its note with it (owner,
 * 2026-12-24), from every row of it that is gone. Its own record says who.
 */
export const eraseNoteOfRemoved = async (
  transaction: Transaction,
  pause: { id: string; clientId: string },
): Promise<void> => {
  await transaction.healthPause.updateMany({
    where: {
      id: { in: await withItsHalves(transaction, pause) },
      deletedAt: { not: null },
      note: { not: null },
    },
    data: { note: null, version: { increment: 1 } },
  });
};

/**
 * Blanks the note as closing the account does, whatever the pause's state: the
 * rows and their dates stay. The version goes up, so a form opened before
 * cannot write the note again.
 */
export const eraseNoteOf = async (
  transaction: Transaction,
  pause: { id: string; clientId: string },
  actor: Actor,
  now: Date,
): Promise<void> => {
  const noted = await transaction.healthPause.findMany({
    where: {
      id: { in: await withItsHalves(transaction, pause) },
      note: { not: null },
    },
    select: { id: true, subscriptionId: true, startsOn: true, endsOn: true },
  });
  for (const row of noted) {
    await transaction.healthPause.update({
      where: { id: row.id },
      data: { note: null, version: { increment: 1 } },
    });
    // As any change of the note, it does not say that there was one.
    await transaction.auditRecord.create({
      data: {
        actionCode: pauseAuditAction('changed'),
        outcome: AuditOutcome.SUCCEEDED,
        actorKind: AuditActorKind.ACCOUNT,
        actorAccountId: actor.audit.accountId,
        actorRole: actor.audit.role,
        impersonationId: actor.audit.impersonationId,
        targetType: 'plan_pause',
        targetId: row.id,
        correlationId: pause.id,
        occurredAt: now,
        metadata: {
          subscriptionId: row.subscriptionId,
          startsOn: civil(row.startsOn),
          endsOn: civil(row.endsOn),
        },
      },
    });
  }
};
