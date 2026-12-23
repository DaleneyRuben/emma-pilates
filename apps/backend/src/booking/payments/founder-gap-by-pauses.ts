import type { Prisma } from '../../generated/prisma/client';
import { PaymentMethod } from '../../generated/prisma/client';

type Reader = Pick<
  Prisma.TransactionClient,
  'auditRecord' | 'healthPauseChange' | 'payment'
>;

/**
 * Whether the studio's pauses made the gap before a next plan already paid
 * (owner 2026-12-22). Confirming a sale judges its gap, so a founder still
 * active then had bought inside the limit, and a health pause decided since
 * is what widened it: a Freeze alone only lengthens a plan. A paid sale voided
 * since is another matter, and so is a place she had lost by then and got
 * back later: that sale was never inside.
 */
export const pausesMadeTheGap = async (
  reader: Reader,
  input: { membershipId: string; clientId: string; nextConfirmedAt: Date },
): Promise<boolean> => {
  const { membershipId, clientId, nextConfirmedAt: since } = input;
  const [pauses, voided, recovered] = await Promise.all([
    reader.healthPauseChange.count({
      where: { healthPause: { clientId }, changedAt: { gt: since } },
    }),
    // A courtesy never counts in the gap, so voiding one opens none.
    reader.payment.count({
      where: {
        clientId,
        voidedAt: { gt: since },
        method: { not: PaymentMethod.COURTESY },
      },
    }),
    reader.auditRecord.count({
      where: {
        actionCode: 'founder_membership.recovered',
        targetId: membershipId,
        occurredAt: { gt: since },
      },
    }),
  ]);
  return pauses > 0 && voided === 0 && recovered === 0;
};
