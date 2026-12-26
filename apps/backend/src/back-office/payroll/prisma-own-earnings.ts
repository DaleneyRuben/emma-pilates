import type { PrismaClient } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import { requirePayee } from '../back-office-errors';
import {
  earlierMonths,
  monthEarnings,
  type EarningStatement,
} from './own-earnings';
import { monthOf } from './pay-period';
import { approvableOn, withoutUndecidedBonus } from './pay-statement-rows';

// Follow-up 339a, «Lo que ganaste por mes» (M10p): her own statements,
// read as months. Keyed on the signed-in Staff Member (ADR-0111).
export const createPrismaOwnEarnings = (
  prisma: PrismaClient,
  dependencies: { now: () => Date },
) => {
  const statementsOf = async (
    staffMemberId: string,
  ): Promise<EarningStatement[]> => {
    const rows = await prisma.payStatement.findMany({
      where: { staffMemberId, deletedAt: null },
      orderBy: { periodStart: 'asc' },
      select: {
        id: true,
        periodStart: true,
        periodEnd: true,
        state: true,
        evaluationId: true,
        totalCentavos: true,
        staffMember: { select: { role: true } },
        salaryPayment: { select: { paidOn: true } },
        lines: {
          where: { deletedAt: null },
          orderBy: { position: 'asc' },
          select: { kind: true, detail: true, amountCentavos: true },
        },
      },
    });
    const today = boliviaDate(dependencies.now());
    const decided = rows.map((row) => withoutUndecidedBonus(row, today));
    return decided.map(({ salaryPayment, staffMember, ...row }) => ({
      ...row,
      state: row.state === 'APPROVED' ? 'APPROVED' : 'DRAFT',
      approvableOn: approvableOn({ ...row, staffMember }),
      paidOn: salaryPayment?.paidOn ?? null,
    }));
  };

  return {
    readMonth: async (month: Date, principal: AuthenticatedPrincipal) => {
      const staffMemberId = requirePayee(principal);
      return monthEarnings(
        await statementsOf(staffMemberId),
        month,
        boliviaDate(dependencies.now()),
      );
    },
    listMonths: async (principal: AuthenticatedPrincipal) => {
      const staffMemberId = requirePayee(principal);
      const today = boliviaDate(dependencies.now());
      return earlierMonths(
        await statementsOf(staffMemberId),
        monthOf(today),
        today,
      );
    },
  };
};

export type OwnEarnings = ReturnType<typeof createPrismaOwnEarnings>;
