import type { Prisma } from '../../generated/prisma/client';
import { detachImageAsset } from '../../uploads/image-asset-attachments';

export const closedClientName = 'Cliente eliminado';

// A pause always has a reason: «Pausas» shows this one as no value.
const erasedReason = '—';

// ADR-0097: the closed Client keeps its rows for the studio's history but
// loses its name, phone, profile photo, and Invoice Data; a Client who ticked the
// promotions box is first copied into an unlinked Promotion Contact, and an
// open Promotions Consent ends (ADR-0098).
export const createPersonalDataSteps = (
  transaction: Prisma.TransactionClient,
) => ({
  keepPromotionContact: async (input: {
    clientId: string;
    accountId: string;
    consentedAt: Date;
  }) => {
    const client = await transaction.client.findUniqueOrThrow({
      where: { id: input.clientId },
      select: {
        name: true,
        phone: true,
        account: { select: { email: true, storeReview: true } },
      },
    });
    // lockClient already refused a Client without a live Account.
    if (client.account === null) throw new Error('Client has no Account');
    // AFT-039: a store reviewer never joins the studio's promotion list.
    if (client.account.storeReview) return;
    await transaction.promotionContact.create({
      data: {
        name: client.name,
        email: client.account.email,
        phone: client.phone,
        consentedAt: input.consentedAt,
      },
    });
  },
  // ADR-0098: the open consent ends with the Account; earlier periods stay.
  endPromotionsConsent: async (input: {
    clientId: string;
    occurredAt: Date;
  }) => {
    const open = await transaction.clientPromotionsConsent.findFirst({
      where: { clientId: input.clientId, withdrawnAt: null, deletedAt: null },
      select: { id: true, consentedAt: true },
    });
    if (open === null) return null;
    await transaction.clientPromotionsConsent.update({
      where: { id: open.id },
      data: { withdrawnAt: input.occurredAt, deletedAt: input.occurredAt },
    });
    return open.consentedAt;
  },
  removeClient: async (input: { clientId: string; occurredAt: Date }) => {
    const { profileImageAssetId } = await transaction.client.findUniqueOrThrow({
      where: { id: input.clientId },
      select: { profileImageAssetId: true },
    });
    // Why her plan was paused is about her health (booking ADR-0017).
    await transaction.healthPause.updateMany({
      where: { clientId: input.clientId, note: { not: null } },
      data: { note: null },
    });
    await transaction.freeze.updateMany({
      where: { clientId: input.clientId },
      data: { reason: erasedReason, refusalReason: null },
    });
    // The team's notes on a contact are about her too.
    await transaction.clientContact.updateMany({
      where: { clientId: input.clientId, note: { not: null } },
      data: { note: null },
    });
    await transaction.client.update({
      where: { id: input.clientId },
      data: {
        deletedAt: input.occurredAt,
        name: closedClientName,
        phone: null,
        profileImageAssetId: null,
        // Follow-up 294 §3: the Invoice Data she saved goes too.
        invoiceTaxId: null,
        invoiceName: null,
        invoiceEveryPayment: false,
        invoiceDataUpdatedAt: null,
      },
    });
    // Follow-up 338b (owner, 2026-12-17): her «Avísame» request stays,
    // removed, so the preventa push and Clientas leave her out.
    await transaction.presaleInterest.updateMany({
      where: { clientId: input.clientId, deletedAt: null },
      data: { deletedAt: input.occurredAt },
    });
    // PAY-007: her sales stay, without the NIT or CI and name she gave.
    await transaction.payment.updateMany({
      where: { clientId: input.clientId, invoiceTaxId: { not: null } },
      data: { invoiceTaxId: null, invoiceName: null },
    });
    if (profileImageAssetId !== null) {
      await detachImageAsset(transaction, {
        imageAssetId: profileImageAssetId,
        now: input.occurredAt,
      });
    }
  },
});
