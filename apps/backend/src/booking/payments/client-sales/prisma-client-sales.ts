import {
  PaymentMethod,
  PaymentState,
  type PrismaClient,
} from '../../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { AdministrationError } from '../../administration/administration-errors';
import { saleLabel } from '../payment-label';

export type ClientSale = {
  paymentId: string;
  kind: 'plan' | 'evaluation';
  planName: string;
  amountCentavos: number;
  method: 'cash' | 'transfer' | 'credit_only';
  state: 'pending' | 'confirmed' | 'voided';
  branchName: string | null;
  soldAt: Date;
  soldByName: string | null;
  soldByYou: boolean;
  mistakeReportedAt: Date | null;
};

// The latest sales are enough for the file; older ones stay on the web.
const saleLimit = 50;

const methods = {
  CASH: 'cash',
  TRANSFER: 'transfer',
  CREDIT_ONLY: 'credit_only',
} as const;

const states = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  VOIDED: 'voided',
} as const;

const staffSeesSales = (principal: AuthenticatedPrincipal): boolean =>
  principal.identity.kind === 'staff' &&
  ['assistant', 'coordinator', 'administrator'].includes(
    principal.identity.role,
  );

// BG-11 (boards E-C15, C15T): «Ventas» on the Client's file. A rejected
// transfer was never a sale and Courtesy Access is no sale (booking
// ADR-0012), so both stay out.
export const createPrismaClientSales = (prisma: PrismaClient) => ({
  list: async (
    clientId: string,
    principal: AuthenticatedPrincipal,
  ): Promise<{ items: ClientSale[] }> => {
    if (!staffSeesSales(principal)) {
      throw new AdministrationError('administration_access_denied');
    }
    const client = await prisma.client.findFirst({
      where: { id: clientId, deletedAt: null },
      select: { id: true },
    });
    if (client === null) throw new AdministrationError('client_not_found');
    const rows = await prisma.payment.findMany({
      where: {
        clientId,
        state: {
          in: [
            PaymentState.PENDING,
            PaymentState.CONFIRMED,
            PaymentState.VOIDED,
          ],
        },
        method: { not: PaymentMethod.COURTESY },
      },
      orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
      take: saleLimit,
      select: {
        id: true,
        kind: true,
        planNameSnapshot: true,
        amountDueCentavos: true,
        method: true,
        state: true,
        submittedAt: true,
        submittedByAccountId: true,
        submittedByAccount: {
          select: { staffMember: { select: { name: true } } },
        },
        collectedAtBranch: { select: { name: true } },
        mistakeReports: {
          where: { deletedAt: null },
          orderBy: { reportedAt: 'asc' },
          take: 1,
          select: { reportedAt: true },
        },
      },
    });
    return {
      items: rows.map((row) => ({
        paymentId: row.id,
        kind: row.kind === 'EVALUATION' ? 'evaluation' : 'plan',
        // Tester NEW-E: an Evaluation reads as «Evaluación nutricional».
        planName: saleLabel(row),
        amountCentavos: row.amountDueCentavos,
        method: methods[row.method as keyof typeof methods],
        state: states[row.state as keyof typeof states],
        branchName: row.collectedAtBranch?.name ?? null,
        soldAt: row.submittedAt,
        soldByName: row.submittedByAccount.staffMember?.name ?? null,
        soldByYou: row.submittedByAccountId === principal.accountId,
        mistakeReportedAt: row.mistakeReports[0]?.reportedAt ?? null,
      })),
    };
  },
});

export type ClientSales = ReturnType<typeof createPrismaClientSales>;
