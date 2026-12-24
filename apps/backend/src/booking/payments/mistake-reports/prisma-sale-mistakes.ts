import type { PrismaClient } from '../../../generated/prisma/client';
import { retrySerializable } from '../../../database/retry-serializable';
import type { NotificationRecorder } from '../../../notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { AdministrationError } from '../../administration/administration-errors';
import {
  reportChange,
  requireSellerOrAdministrator,
  type ReportedSale,
} from './sale-mistake-rules';

export type SaleMistakeView = {
  reason: string;
  reportedAt: Date;
  soldByName: string | null;
  reportedByName: string | null;
  /** Where a sale in cash was collected; null for a transfer. */
  branchName: string | null;
};

// BG-12: administration reads who sold the Payment and who reported it.
const staffName = { select: { staffMember: { select: { name: true } } } };
const reportSelect = {
  reason: true,
  reportedAt: true,
  reportedByAccount: staffName,
} as const;
const saleSelect = {
  submittedByAccount: staffName,
  collectedAtBranch: { select: { name: true } },
} as const;
const toView = (
  report: {
    reason: string;
    reportedAt: Date;
    reportedByAccount: { staffMember: { name: string } | null };
  },
  sale: {
    submittedByAccount: { staffMember: { name: string } | null };
    collectedAtBranch: { name: string } | null;
  },
): SaleMistakeView => ({
  reason: report.reason,
  reportedAt: report.reportedAt,
  soldByName: sale.submittedByAccount.staffMember?.name ?? null,
  reportedByName: report.reportedByAccount.staffMember?.name ?? null,
  branchName: sale.collectedAtBranch?.name ?? null,
});

const states: Record<string, ReportedSale['state']> = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  REJECTED: 'rejected',
  VOIDED: 'voided',
};

const staffCanRead = (principal: AuthenticatedPrincipal): boolean =>
  principal.identity.kind === 'staff' &&
  ['assistant', 'coordinator', 'administrator'].includes(
    principal.identity.role,
  );

// Staff usability 3.7: the seller's report and the Administrators' notice.
export const createPrismaSaleMistakes = (
  prisma: PrismaClient,
  dependencies: { recordNotification: NotificationRecorder; now?: () => Date },
) => {
  const now = dependencies.now ?? (() => new Date());
  return {
    report: (
      paymentId: string,
      reason: unknown,
      principal: AuthenticatedPrincipal,
    ): Promise<SaleMistakeView> =>
      retrySerializable(() =>
        prisma.$transaction(
          async (transaction) => {
            const instant = now();
            const sale = await transaction.payment.findUnique({
              where: { id: paymentId },
              select: {
                id: true,
                state: true,
                submittedByAccountId: true,
                ...saleSelect,
                client: { select: { name: true } },
                mistakeReports: {
                  where: { deletedAt: null },
                  select: reportSelect,
                },
              },
            });
            if (sale === null) {
              if (!staffCanRead(principal)) {
                throw new AdministrationError('administration_access_denied');
              }
              throw new AdministrationError('sale_not_found');
            }
            const existing = sale.mistakeReports[0] ?? null;
            const decided = reportChange(
              principal,
              {
                submittedByAccountId: sale.submittedByAccountId,
                state: states[sale.state],
                reported: existing !== null,
              },
              reason,
            );
            // reportChange answers «nothing» only once a report exists.
            if (decided.change === 'nothing' && existing !== null) {
              return toView(existing, sale);
            }
            const report = await transaction.paymentMistakeReport.create({
              data: {
                paymentId: sale.id,
                reportedByAccountId: principal.accountId,
                reason: decided.reason,
                reportedAt: instant,
              },
              select: { id: true, ...reportSelect },
            });
            const administrators = await transaction.account.findMany({
              where: {
                id: { not: principal.accountId },
                activatedAt: { not: null },
                disabledAt: null,
                deletedAt: null,
                staffMember: { role: 'ADMINISTRATOR', deletedAt: null },
              },
              select: { id: true },
            });
            for (const administrator of administrators) {
              await dependencies.recordNotification(transaction, {
                accountId: administrator.id,
                category: 'subscription_payment',
                type: 'sale_mistake_reported',
                businessEventKey: `sale-mistake:${report.id}`,
                title: 'Venta con error',
                message: `Avisaron un error en la venta a ${sale.client.name}: ${decided.reason}`,
                destination: { type: 'payment', id: sale.id },
                occurredAt: instant,
              });
            }
            return toView(report, sale);
          },
          { isolationLevel: 'Serializable' },
        ),
      ),

    read: async (
      paymentId: string,
      principal: AuthenticatedPrincipal,
    ): Promise<SaleMistakeView | null> => {
      if (!staffCanRead(principal)) {
        throw new AdministrationError('administration_access_denied');
      }
      const sale = await prisma.payment.findUnique({
        where: { id: paymentId },
        select: { submittedByAccountId: true, ...saleSelect },
      });
      if (sale === null) throw new AdministrationError('sale_not_found');
      requireSellerOrAdministrator(principal, sale);
      const report = await prisma.paymentMistakeReport.findFirst({
        where: { paymentId, deletedAt: null },
        select: reportSelect,
      });
      return report === null ? null : toView(report, sale);
    },
  };
};

export type SaleMistakes = ReturnType<typeof createPrismaSaleMistakes>;
