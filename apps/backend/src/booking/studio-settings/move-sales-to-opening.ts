import type { Prisma } from '../../generated/prisma/client';
import { AuditActorKind, AuditOutcome } from '../../generated/prisma/enums';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import type { AdministratorActor } from '../administration/administration-errors';
import {
  moveSoldPlans,
  readUnconfirmedMoves,
  type StartMove,
} from '../payments/opening-date-moves';

const civil = (date: Date): string => date.toISOString().slice(0, 10);

/**
 * Booking ADR-0018 (owner, 2026-12-23): when the Opening Date moves to a day
 * still ahead, no Plan sold is spent while the studio is closed. Runs before
 * the new version is written, in its transaction. Tells nobody.
 */
export const moveSalesToOpening = async (
  transaction: Prisma.TransactionClient,
  input: {
    previousOpening: string | null;
    openingDate: string | null;
    actor: AdministratorActor;
    now: Date;
    correlationId: string;
  },
): Promise<void> => {
  if (
    input.openingDate === null ||
    input.openingDate === input.previousOpening
  ) {
    return;
  }
  const today = boliviaDate(input.now);
  const openingDate = new Date(`${input.openingDate}T00:00:00.000Z`);
  if (openingDate <= today) return;

  // Postponed on the very day it was to open: what starts today has not begun.
  const opensToday = input.previousOpening === civil(today);
  const moves: StartMove[] = [
    ...(await readUnconfirmedMoves(transaction, openingDate)),
    ...(await moveSoldPlans(transaction, {
      openingDate,
      notStartedAfter: opensToday ? addCivilDays(today, -1) : today,
      now: input.now,
    })),
  ];
  if (moves.length === 0) return;
  const { audit } = input.actor;
  await transaction.auditRecord.createMany({
    data: moves.map((move) => ({
      actionCode: 'studio_settings.sale_start_moved',
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.ACCOUNT,
      actorAccountId: audit.accountId,
      actorRole: audit.role,
      impersonationId: audit.impersonationId,
      targetType: move.target,
      targetId: move.id,
      correlationId: input.correlationId,
      metadata: {
        clientId: move.clientId,
        previousStartsOn: civil(move.previousStartsOn),
        startsOn: civil(move.startsOn),
      },
      occurredAt: input.now,
    })),
  });
};
