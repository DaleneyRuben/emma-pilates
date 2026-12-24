import {
  AuditActorKind,
  AuditOutcome,
  CreditLedgerActorKind,
  FounderMembershipStatus,
  PaymentKind,
  PaymentMethod,
  PaymentState,
  PurchaseIntentState,
  type Prisma,
  type PrismaClient,
} from '../../../generated/prisma/client';
import { auditActorOf } from '../../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../../time/bolivia-time';
import {
  AdministrationError,
  requireOperations,
} from '../../administration/administration-errors';
import { clientPhotoOf } from '../../client/client-photo-of';
import { BookingAccessDeniedError } from '../../commands/create-booking';
import { PaymentRuleError } from '../payment-errors';
import { createSaleTransaction } from '../sale-transactions';
import { releasePurchaseIntent } from './release-purchase-intent';
import {
  byUrgency,
  listedAfterDeadlineMilliseconds,
  restAfterContactMilliseconds,
  type UnfinishedPurchase,
} from './unfinished-purchase';

const purchaseSelect = {
  id: true,
  clientId: true,
  createdAt: true,
  classAllowanceSnapshot: true,
  amountDueCentavos: true,
  receiptImageAssetId: true,
  state: true,
  expiresAt: true,
  client: { select: { name: true, phone: true, profileImageAssetId: true } },
  founderMembership: { select: { status: true, deletedAt: true } },
} as const satisfies Prisma.PurchaseIntentSelect;

type PurchaseRow = Prisma.PurchaseIntentGetPayload<{
  select: typeof purchaseSelect;
}>;

const toPurchase = (row: PurchaseRow, now: Date): UnfinishedPurchase => {
  const open = row.state === PurchaseIntentState.OPEN && row.expiresAt > now;
  const hasReceipt = row.receiptImageAssetId !== null;
  return {
    purchaseIntentId: row.id,
    clientId: row.clientId,
    name: row.client.name,
    photo: clientPhotoOf(row.client.profileImageAssetId),
    phone: row.client.phone,
    classAllowance: row.classAllowanceSnapshot,
    amountDueCentavos: row.amountDueCentavos,
    hasReceipt,
    expiresAt: row.expiresAt,
    open,
    contactable: hasReceipt || !open,
    holdsFounderPlace:
      row.founderMembership?.status === FounderMembershipStatus.RESERVED &&
      row.founderMembership.deletedAt === null,
  };
};

// Whoever charges a Client may see and close the purchase that stops the sale.
const requireSalesDesk = (principal: AuthenticatedPrincipal): void => {
  if (
    principal.identity.kind !== 'staff' ||
    !['assistant', 'coordinator', 'administrator'].includes(
      principal.identity.role,
    )
  ) {
    throw new AdministrationError('administration_access_denied');
  }
};

const purchaseNotFound = () =>
  new PaymentRuleError(
    'purchase_intent_not_found',
    'Purchase Intent not found',
  );

const receiptSent = () =>
  new PaymentRuleError(
    'purchase_intent_not_open',
    'The receipt was already sent',
  );

const purchaseAudit = (
  actor: ReturnType<typeof auditActorOf>,
  purchaseIntentId: string,
  now: Date,
) => ({
  outcome: AuditOutcome.SUCCEEDED,
  actorKind: AuditActorKind.ACCOUNT,
  actorAccountId: actor.accountId,
  actorRole: actor.role,
  impersonationId: actor.impersonationId,
  targetType: 'purchase_intent',
  targetId: purchaseIntentId,
  correlationId: purchaseIntentId,
  occurredAt: now,
});

// «Compras sin terminar»: a Client chose a Plan in the app and did not send
// her receipt.
export const createPrismaUnfinishedPurchases = (
  prisma: PrismaClient,
  dependencies: { now: () => Date } = { now: () => new Date() },
) => {
  const inSaleTransaction = createSaleTransaction(prisma);

  // A Client counts once, with her newest purchase, and not at all after a
  // later sale.
  const withoutLaterSale = async (
    rows: PurchaseRow[],
  ): Promise<PurchaseRow[]> => {
    const clientIds = [...new Set(rows.map((row) => row.clientId))];
    const [intents, payments] = await Promise.all([
      prisma.purchaseIntent.groupBy({
        by: ['clientId'],
        where: { clientId: { in: clientIds } },
        _max: { createdAt: true },
      }),
      prisma.payment.groupBy({
        by: ['clientId'],
        where: {
          clientId: { in: clientIds },
          kind: PaymentKind.PLAN,
          // Courtesy Access charges her nothing.
          method: { not: PaymentMethod.COURTESY },
          state: { notIn: [PaymentState.REJECTED, PaymentState.VOIDED] },
        },
        _max: { submittedAt: true },
      }),
    ]);
    const newest = new Map(
      intents.map((row) => [row.clientId, row._max.createdAt]),
    );
    const paid = new Map(
      payments.map((row) => [row.clientId, row._max.submittedAt]),
    );
    return rows.filter((row) => {
      const lastPaid = paid.get(row.clientId) ?? null;
      return (
        newest.get(row.clientId)?.getTime() === row.createdAt.getTime() &&
        (lastPaid === null || lastPaid < row.createdAt)
      );
    });
  };

  // Closing one that already ended changes nothing; one whose receipt was
  // sent is a Payment to review, and is refused. With `clientId`, only hers.
  const closePurchase = (input: {
    purchaseIntentId: string;
    principal: AuthenticatedPrincipal;
    clientId?: string;
  }): Promise<void> => {
    const { purchaseIntentId, principal, clientId } = input;
    return inSaleTransaction(async (transaction) => {
      const now = dependencies.now();
      const intent = await transaction.purchaseIntent.findFirst({
        where: {
          id: purchaseIntentId,
          ...(clientId === undefined ? {} : { clientId }),
        },
        select: { state: true, expiresAt: true },
      });
      if (intent === null) throw purchaseNotFound();
      if (intent.state === PurchaseIntentState.SUBMITTED) throw receiptSent();
      // After the deadline nobody closes it: it ends as the job ends it.
      const over = intent.expiresAt <= now;
      const released = await releasePurchaseIntent(transaction, {
        purchaseIntentId,
        now,
        actor: {
          kind: CreditLedgerActorKind.ACCOUNT,
          accountId: principal.accountId,
        },
        keepFounderPlace: clientId !== undefined && !over,
      });
      if (released === null || over) return;
      await transaction.auditRecord.create({
        data: {
          actionCode: 'purchase_intent.closed',
          ...purchaseAudit(auditActorOf(principal), purchaseIntentId, now),
          metadata: released,
        },
      });
    });
  };

  return {
    list: async (
      principal: AuthenticatedPrincipal,
    ): Promise<{ items: UnfinishedPurchase[]; totalItems: number }> => {
      requireOperations(principal);
      const now = dependencies.now();
      const today = boliviaDate(now);
      const rows = await prisma.purchaseIntent.findMany({
        where: {
          contactedAt: null,
          expiresAt: {
            gt: new Date(now.getTime() - listedAfterDeadlineMilliseconds),
          },
          OR: [
            { state: PurchaseIntentState.OPEN },
            // One closed by hand ended before its deadline.
            {
              state: PurchaseIntentState.EXPIRED,
              expiredAt: { gte: prisma.purchaseIntent.fields.expiresAt },
            },
          ],
          client: {
            deletedAt: null,
            // Nobody writes to her while she is paused (booking ADR-0017).
            healthPauses: {
              none: {
                deletedAt: null,
                startsOn: { lte: today },
                endsOn: { gte: today },
              },
            },
          },
        },
        select: purchaseSelect,
      });
      const items = (await withoutLaterSale(rows))
        .map((row) => toPurchase(row, now))
        .sort(byUrgency);
      return { items, totalItems: items.length };
    },

    /** Who was marked «Contactada» less than seven days ago. */
    contactedLately: async (
      principal: AuthenticatedPrincipal,
    ): Promise<string[]> => {
      requireOperations(principal);
      const rows = await prisma.purchaseIntent.findMany({
        where: {
          contactedAt: {
            gt: new Date(
              dependencies.now().getTime() - restAfterContactMilliseconds,
            ),
          },
        },
        distinct: ['clientId'],
        select: { clientId: true },
      });
      return rows.map((row) => row.clientId);
    },

    /** The purchase that stops a sale at the desk, or null. */
    findOpenOf: async (
      clientId: string,
      principal: AuthenticatedPrincipal,
    ): Promise<UnfinishedPurchase | null> => {
      requireSalesDesk(principal);
      const now = dependencies.now();
      const row = await prisma.purchaseIntent.findFirst({
        where: {
          clientId,
          state: PurchaseIntentState.OPEN,
          expiresAt: { gt: now },
        },
        select: purchaseSelect,
      });
      return row === null ? null : toPurchase(row, now);
    },

    // «Contactada»: she is written to once for each purchase, so it leaves the
    // list and sends no reminder. A second mark keeps the first.
    markContacted: async (
      purchaseIntentId: string,
      principal: AuthenticatedPrincipal,
    ): Promise<void> => {
      requireOperations(principal);
      const actor = auditActorOf(principal);
      await prisma.$transaction(async (transaction) => {
        const now = dependencies.now();
        const intent = await transaction.purchaseIntent.findUnique({
          where: { id: purchaseIntentId },
          select: { clientId: true },
        });
        if (intent === null) throw purchaseNotFound();
        const marked = await transaction.purchaseIntent.updateMany({
          where: {
            id: purchaseIntentId,
            contactedAt: null,
            state: { not: PurchaseIntentState.SUBMITTED },
          },
          data: { contactedAt: now, contactedByAccountId: principal.accountId },
        });
        if (marked.count === 0) {
          const { state } = await transaction.purchaseIntent.findUniqueOrThrow({
            where: { id: purchaseIntentId },
            select: { state: true },
          });
          if (state === PurchaseIntentState.SUBMITTED) throw receiptSent();
          return;
        }
        await transaction.auditRecord.create({
          data: {
            actionCode: 'purchase_intent.contacted',
            ...purchaseAudit(actor, purchaseIntentId, now),
            metadata: { clientId: intent.clientId },
          },
        });
      });
    },

    /** «Deshacer»: she comes back to the list while she belongs there. */
    undoContacted: async (
      purchaseIntentId: string,
      principal: AuthenticatedPrincipal,
    ): Promise<void> => {
      requireOperations(principal);
      const actor = auditActorOf(principal);
      await prisma.$transaction(async (transaction) => {
        const now = dependencies.now();
        const intent = await transaction.purchaseIntent.findUnique({
          where: { id: purchaseIntentId },
          select: { clientId: true },
        });
        if (intent === null) throw purchaseNotFound();
        const undone = await transaction.purchaseIntent.updateMany({
          where: { id: purchaseIntentId, contactedAt: { not: null } },
          data: { contactedAt: null, contactedByAccountId: null },
        });
        if (undone.count === 0) return;
        await transaction.auditRecord.create({
          data: {
            actionCode: 'purchase_intent.contact_undone',
            ...purchaseAudit(actor, purchaseIntentId, now),
            metadata: { clientId: intent.clientId },
          },
        });
      });
    },

    close: async (
      purchaseIntentId: string,
      principal: AuthenticatedPrincipal,
    ): Promise<void> => {
      requireSalesDesk(principal);
      await closePurchase({ purchaseIntentId, principal });
    },

    /** «Elegir otro plan»: her own, and her discounted place waits for her. */
    closeOwn: async (
      purchaseIntentId: string,
      principal: AuthenticatedPrincipal,
    ): Promise<void> => {
      if (principal.identity.kind !== 'client') {
        throw new BookingAccessDeniedError();
      }
      const { clientId } = principal.identity;
      await closePurchase({ purchaseIntentId, principal, clientId });
    },
  };
};

export type UnfinishedPurchases = ReturnType<
  typeof createPrismaUnfinishedPurchases
>;
