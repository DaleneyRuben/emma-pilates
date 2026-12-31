import type { Prisma } from '../../generated/prisma/client';
import { AuditActorKind, AuditOutcome } from '../../generated/prisma/enums';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import type { AdministratorActor } from '../administration/administration-errors';
import {
  countSoldPlansMoved,
  countUnconfirmedMoved,
  moveSales,
  saleStartMoved,
} from '../payments/opening-date-moves';

const civil = (date: Date): string => date.toISOString().slice(0, 10);

type OpeningChange = {
  previousOpening: string | null;
  openingDate: string | null;
  now: Date;
};

// What a new Opening Date moves, or null when it moves nothing.
const movedBy = (change: OpeningChange) => {
  if (
    change.openingDate === null ||
    change.openingDate === change.previousOpening
  ) {
    return null;
  }
  const today = boliviaDate(change.now);
  const openingDate = new Date(`${change.openingDate}T00:00:00.000Z`);
  if (openingDate <= today) return null;
  // Postponed on the very day it was to open: what starts today has not begun.
  const opensToday = change.previousOpening === civil(today);
  return {
    openingDate,
    notStartedAfter: opensToday ? addCivilDays(today, -1) : today,
  };
};

/**
 * The paid Plans, confirmed or in review, that would start on that day if it
 * were saved: said before the Administrator saves it.
 */
export const countPlansMovedToOpening = async (
  client: Pick<Prisma.TransactionClient, '$queryRaw'>,
  change: OpeningChange,
): Promise<number> => {
  const moved = movedBy(change);
  if (moved === null) return 0;
  const [unconfirmed, sold] = await Promise.all([
    countUnconfirmedMoved(client, moved),
    countSoldPlansMoved(client, moved),
  ]);
  return sold + unconfirmed;
};

/**
 * Booking ADR-0018 (owner, 2026-12-23): when the Opening Date moves to a day
 * still ahead, no Plan sold is spent while the studio is closed. Runs before
 * the new version is written, in its transaction. Tells nobody.
 */
export const moveSalesToOpening = async (
  transaction: Prisma.TransactionClient,
  input: OpeningChange & {
    actor: AdministratorActor;
    correlationId: string;
  },
): Promise<void> => {
  const moved = movedBy(input);
  if (moved === null) return;
  const { audit } = input.actor;
  const moves = await moveSales(transaction, {
    ...moved,
    now: input.now,
    actor: audit,
  });
  if (moves.length === 0) return;
  await transaction.auditRecord.createMany({
    data: moves.map((move) => ({
      actionCode: saleStartMoved,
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
