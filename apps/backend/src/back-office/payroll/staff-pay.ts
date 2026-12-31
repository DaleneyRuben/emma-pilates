import type { PrismaClient } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaInstant } from '../../time/bolivia-time';
import { requireAdministrator } from '../back-office-errors';
import { evaluationsWithoutAmount } from './evaluations-without-amount';
import { monthPeriod } from './pay-period';
import {
  approvableOn,
  lineKinds,
  statementSelect,
  toView,
} from './pay-statement-rows';

export type StaffPayStanding = 'to_pay' | 'later' | 'paid';
export type PayoutQrState = 'none' | 'available' | 'flagged';

// AFT-027 (follow-up 339b): a closed period still held by a class without
// its Attendance waits in Más adelante with the periods still running.
export const staffPayStanding = (
  row: {
    state: string;
    approvableOn: Date;
    paidOn: Date | null;
    heldByAttendance?: boolean;
  },
  now: Date,
): StaffPayStanding => {
  if (row.state === 'APPROVED') return 'paid';
  if (row.heldByAttendance === true) return 'later';
  return now >= boliviaInstant(row.approvableOn, 0) ? 'to_pay' : 'later';
};

type Total = { count: number; totalCentavos: number };

export const summarizeStaffPay = (
  rows: {
    staffMemberId: string;
    standing: StaffPayStanding;
    totalCentavos: number;
    paidAmountCentavos: number | null;
  }[],
): { toPay: Total; later: Total; paid: Total } => {
  const totalOf = (standing: StaffPayStanding): Total => {
    const matching = rows.filter((row) => row.standing === standing);
    // AFT-027 (E-D31p, «Por pagar · 4 · Bs 880»): payments, not people.
    return {
      count: matching.length,
      totalCentavos: matching.reduce(
        (total, row) => total + (row.paidAmountCentavos ?? row.totalCentavos),
        0,
      ),
    };
  };
  return {
    toPay: totalOf('to_pay'),
    later: totalOf('later'),
    paid: totalOf('paid'),
  };
};

const standingOrder: Record<StaffPayStanding, number> = {
  to_pay: 0,
  later: 1,
  paid: 2,
};

// Owner, 2026-11-28 (staff payments): «Sueldos del personal» in the app and
// Dinero › Sueldos › «Personal» on the web. Every statement still unpaid that
// starts before the month ends, whatever its period, and every one paid in
// the month; each with the person's role and whether her QR pays.
export const createPrismaStaffPay = (
  prisma: PrismaClient,
  dependencies: { now: () => Date },
) => ({
  readStaffPay: async (
    query: { month: Date },
    principal: AuthenticatedPrincipal,
  ) => {
    requireAdministrator(principal);
    const window = monthPeriod(query.month);
    const now = dependencies.now();
    const rows = await prisma.payStatement.findMany({
      where: {
        deletedAt: null,
        OR: [
          { state: 'DRAFT', periodStart: { lt: window.until } },
          {
            state: 'APPROVED',
            salaryPayment: {
              paidOn: { gte: window.from, lt: window.until },
            },
          },
          // Paid this month with an earlier day: it still shows as paid in
          // the month it was recorded (review, 2026-11-28).
          {
            state: 'APPROVED',
            approvedAt: {
              gte: boliviaInstant(window.from, 0),
              lt: boliviaInstant(window.until, 0),
            },
          },
        ],
      },
      select: {
        ...statementSelect,
        salaryPayment: {
          select: {
            paidOn: true,
            amountCentavos: true,
            receiptImageAssetId: true,
          },
        },
      },
    });
    // V12-5: who held Evaluations by this month that no amount pays yet.
    const withoutAmount = new Map<
      string,
      { staffMemberId: string; staffMemberName: string; month: Date | null }
    >();
    for (const held of await evaluationsWithoutAmount(prisma, {
      now,
      before: window.until,
    })) {
      if (withoutAmount.has(held.staffMemberId)) continue;
      withoutAmount.set(held.staffMemberId, {
        staffMemberId: held.staffMemberId,
        staffMemberName: held.staffMemberName,
        month: held.hasAnyAmount ? held.month : null,
      });
    }
    const qrs = await prisma.staffPayoutQr.findMany({
      where: {
        staffMemberId: {
          in: [...new Set(rows.map((row) => row.staffMemberId))],
        },
        replacedAt: null,
      },
      select: { staffMemberId: true, problemReportedAt: true },
    });
    const qrOf = (staffMemberId: string): PayoutQrState => {
      const qr = qrs.find((current) => current.staffMemberId === staffMemberId);
      if (qr === undefined) return 'none';
      return qr.problemReportedAt === null ? 'available' : 'flagged';
    };
    const listed = rows
      .map(({ salaryPayment, ...row }) => ({
        statement: toView({ ...row, salaryPayment }),
        role: row.staffMember.role.toLowerCase(),
        standing: staffPayStanding(
          {
            state: row.state,
            approvableOn: approvableOn(row),
            paidOn: salaryPayment?.paidOn ?? null,
            heldByAttendance: row.lines.some(
              (line) =>
                line.kind === lineKinds.attendance_pending ||
                line.kind === lineKinds.attendance_in_review,
            ),
          },
          now,
        ),
        paidOn: salaryPayment?.paidOn ?? null,
        paidAmountCentavos: salaryPayment?.amountCentavos ?? null,
        hasReceipt: (salaryPayment?.receiptImageAssetId ?? null) !== null,
        payoutQr: qrOf(row.staffMemberId),
      }))
      .sort(
        (a, b) =>
          standingOrder[a.standing] - standingOrder[b.standing] ||
          (a.standing === 'paid'
            ? (b.paidOn?.getTime() ?? 0) - (a.paidOn?.getTime() ?? 0)
            : 0) ||
          a.statement.staffMemberName.localeCompare(
            b.statement.staffMemberName,
            'es',
          ) ||
          a.statement.periodStart.getTime() - b.statement.periodStart.getTime(),
      );
    return {
      month: window.from,
      rows: listed,
      withoutAmount: [...withoutAmount.values()],
      ...summarizeStaffPay(
        listed.map((row) => ({
          staffMemberId: row.statement.staffMemberId,
          standing: row.standing,
          totalCentavos: row.statement.totalCentavos,
          paidAmountCentavos: row.paidAmountCentavos,
        })),
      ),
    };
  },
});

export type StaffPay = ReturnType<typeof createPrismaStaffPay>;
