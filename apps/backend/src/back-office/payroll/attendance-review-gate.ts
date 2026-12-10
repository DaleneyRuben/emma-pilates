import type { Prisma } from '../../generated/prisma/client';
import { boliviaInstant } from '../../time/bolivia-time';
import { BackOfficeError } from '../back-office-errors';

// Staff usability scenario 6 (owner, 2026-12-05): a Trainer is not paid for
// a period while one of its classes waits for the Administrator's «Sí vino»
// or «No vino», nor from a draft written before she answered.
export const requireNoAttendanceInReview = async (
  transaction: Prisma.TransactionClient,
  statement: {
    id: string;
    staffMemberId: string;
    periodStart: Date;
    periodEnd: Date;
  },
): Promise<void> => {
  const [open, staleLine] = await Promise.all([
    transaction.attendanceReview.findFirst({
      where: {
        deletedAt: null,
        answer: null,
        session: {
          trainerStaffMemberId: statement.staffMemberId,
          startsAt: {
            gte: boliviaInstant(statement.periodStart, 0),
            lt: boliviaInstant(statement.periodEnd, 0),
          },
        },
      },
      select: { id: true },
    }),
    transaction.payStatementLine.findFirst({
      where: {
        payStatementId: statement.id,
        deletedAt: null,
        kind: 'ATTENDANCE_IN_REVIEW',
      },
      select: { id: true },
    }),
  ]);
  if (open !== null || staleLine !== null) {
    throw new BackOfficeError('pay_statement_attendance_in_review');
  }
};
