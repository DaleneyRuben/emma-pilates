import type { Prisma } from '../../generated/prisma/client';
import { AuditActorKind, AuditOutcome } from '../../generated/prisma/client';
import { pauseCarriedAction } from './absorbed-days';
import { pauseAuditAction } from './pause-audit-action';
import type { Actor } from './settle-health-pause';

type Transaction = Prisma.TransactionClient;

const civil = (date: Date): string => date.toISOString().slice(0, 10);

// A renewal that begins inside a pause splits it, and both halves keep the
// note (booking ADR-0005): every row that came from the same pause.
const withItsHalves = async (
  transaction: Transaction,
  pause: { id: string; clientId: string },
): Promise<string[]> => {
  const all = await transaction.healthPause.findMany({
    where: { clientId: pause.clientId },
    select: { id: true },
  });
  const splits = await transaction.auditRecord.findMany({
    where: {
      actionCode: pauseCarriedAction,
      targetId: { in: all.map(({ id }) => id) },
    },
    select: { targetId: true, metadata: true },
  });
  const pairs = splits.flatMap(({ targetId, metadata }) => {
    const { splitFrom } = metadata as { splitFrom: string | null };
    return targetId === null || splitFrom === null
      ? []
      : [[targetId, splitFrom]];
  });
  const found = new Set([pause.id]);
  let size: number;
  do {
    size = found.size;
    for (const pair of pairs) {
      if (pair.some((id) => found.has(id))) pair.forEach((id) => found.add(id));
    }
  } while (found.size > size);
  return [...found];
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
