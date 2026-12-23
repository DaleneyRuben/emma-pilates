import type { PrismaClient } from '../../../generated/prisma/client';
import { FounderMembershipStatus } from '../../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { requireDeskRole } from '../desk-seller';
import { quoteDeskTransfer } from '../desk-transfer-quote';
import { deskHold, deskHoldMilliseconds } from '../founder-reservation';
import { createSaleTransaction } from '../sale-transactions';

export type ShowQrCommand = {
  clientId: string;
  planId: string;
  startsOn?: string;
  expectedAmountCentavos?: number;
};

export type QrQuote = {
  amountDueCentavos: number;
  /** Until when that price is hers; null when it depends on no free place. */
  heldUntil: Date | null;
};

export type QrHolds = {
  show: (
    command: ShowQrCommand,
    principal: AuthenticatedPrincipal,
  ) => Promise<QrQuote>;
  release: (
    command: { clientId: string },
    principal: AuthenticatedPrincipal,
  ) => Promise<void>;
};

const heldUntil = (since: Date) =>
  new Date(since.getTime() + deskHoldMilliseconds);

/**
 * Owner, 2026-12-23. When reception shows the studio's QR, the Client pays the
 * amount on screen: her discounted place counts as taken for 15 minutes. It is
 * a founder place reserved before its sale exists; the sale takes it over, and
 * `lockBuyer` frees it once the time is up. Showing the QR again keeps the
 * same place and the same end.
 */
export const createQrHolds = (
  prisma: PrismaClient,
  dependencies: { now: () => Date },
): QrHolds => {
  const inSaleTransaction = createSaleTransaction(prisma);

  return {
    show(command, principal) {
      requireDeskRole(principal);
      return inSaleTransaction(async (transaction) => {
        const now = dependencies.now();
        const { priced, amountDueCentavos, heldFounder, keptPlaceUntil } =
          await quoteDeskTransfer(transaction, { ...command, now });
        if (priced.numberToReserve !== null) {
          await transaction.founderMembership.create({
            data: {
              clientId: command.clientId,
              number: priced.numberToReserve,
              since: now,
              status: FounderMembershipStatus.RESERVED,
            },
            select: { id: true },
          });
          return { amountDueCentavos, heldUntil: heldUntil(now) };
        }
        const ownHold =
          priced.holdsFounderPlace &&
          heldFounder?.status === FounderMembershipStatus.RESERVED;
        return {
          amountDueCentavos,
          // A place kept from a purchase she closed ends with it (ADR-0020).
          heldUntil: ownHold
            ? (keptPlaceUntil ?? heldUntil(heldFounder.since))
            : null,
        };
      });
    },

    async release({ clientId }, principal) {
      requireDeskRole(principal);
      await inSaleTransaction((transaction) =>
        transaction.founderMembership.updateMany({
          where: { ...deskHold, clientId },
          data: { deletedAt: dependencies.now() },
        }),
      );
    },
  };
};
