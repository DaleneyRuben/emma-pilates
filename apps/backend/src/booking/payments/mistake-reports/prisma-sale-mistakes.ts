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

export type SaleMistakeView = { reason: string; reportedAt: Date };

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
                client: { select: { name: true } },
                mistakeReports: {
                  where: { deletedAt: null },
                  select: { reason: true, reportedAt: true },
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
            if (decided.change === 'nothing') return existing;
            const report = await transaction.paymentMistakeReport.create({
              data: {
                paymentId: sale.id,
                reportedByAccountId: principal.accountId,
                reason: decided.reason,
                reportedAt: instant,
              },
              select: { id: true, reason: true, reportedAt: true },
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
            return { reason: report.reason, reportedAt: report.reportedAt };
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
        select: { submittedByAccountId: true },
      });
      if (sale === null) throw new AdministrationError('sale_not_found');
      requireSellerOrAdministrator(principal, sale);
      return prisma.paymentMistakeReport.findFirst({
        where: { paymentId, deletedAt: null },
        select: { reason: true, reportedAt: true },
      });
    },
  };
};

export type SaleMistakes = ReturnType<typeof createPrismaSaleMistakes>;
