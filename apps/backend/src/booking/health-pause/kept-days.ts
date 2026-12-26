import type { Prisma } from '../../generated/prisma/client';
import { pauseCarriedAction } from './absorbed-days';

type Change = {
  kind: string;
  startsOnBefore: Date | null;
  endsOnBefore: Date | null;
  startsOnAfter: Date | null;
  endsOnAfter: Date | null;
  changedAt: Date;
};

type Row = { id: string; changes: readonly Change[] };

/** The instants at which a sale took a pause along, and at which one was voided. */
export type SaleMoves = {
  carried: ReadonlyMap<string, ReadonlySet<number>>;
  voided: ReadonlySet<number>;
};

export const readSaleMoves = async (
  reader: Pick<Prisma.TransactionClient, 'auditRecord' | 'payment'>,
  clientId: string,
  pauseIds: readonly string[],
): Promise<SaleMoves> => {
  const audits = await reader.auditRecord.findMany({
    where: { actionCode: pauseCarriedAction, targetId: { in: [...pauseIds] } },
    select: { targetId: true, occurredAt: true },
  });
  const sales = await reader.payment.findMany({
    where: { clientId, voidedAt: { not: null } },
    select: { voidedAt: true },
  });
  const carried = new Map<string, Set<number>>();
  for (const { targetId, occurredAt } of audits) {
    if (targetId === null) continue;
    carried.set(
      targetId,
      (carried.get(targetId) ?? new Set()).add(+occurredAt),
    );
  }
  return {
    carried,
    voided: new Set(sales.map(({ voidedAt }) => +voidedAt!)),
  };
};

/**
 * What the studio reads as the history of a pause, without what kept its days:
 * a sale that took it whole to another plan, and a void that handed it back or
 * joined its halves again (booking ADR-0017). The cut of a renewal that split
 * it stays: the screens find there who gave the other half.
 */
export const changesOfItsDays = <Pause extends Row>(
  { id, changes }: Pause,
  { carried, voided }: SaleMoves,
): Pause['changes'][number][] =>
  changes.filter((change) => {
    if (change.kind !== 'changed') return true;
    const sameStart = +change.startsOnBefore! === +change.startsOnAfter!;
    const grown = +change.endsOnAfter! - +change.endsOnBefore!;
    const at = +change.changedAt;
    const taken = grown === 0 && carried.get(id)?.has(at) === true;
    const handedBack = grown >= 0 && voided.has(at);
    return !(sameStart && (taken || handedBack));
  });
