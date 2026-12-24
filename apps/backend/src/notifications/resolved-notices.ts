import type { Prisma, PrismaClient } from '../generated/prisma/client';
import { notificationCutoff } from './remove-notification';

type Reader = Pick<
  PrismaClient,
  | 'notification'
  | 'attendanceReview'
  | 'nutritionistDayOff'
  | 'paymentMistakeReport'
  | 'payStatement'
>;

/** A line that holds a salary until the attendance is known. */
const holdsSalary = {
  deletedAt: null,
  kind: { in: ['ATTENDANCE_PENDING', 'ATTENDANCE_IN_REVIEW'] },
} satisfies Prisma.PayStatementLineWhereInput;

type AskingType =
  | 'attendance_review'
  | 'day_off_requested'
  | 'sale_mistake_reported'
  | 'salaries_due'
  | 'salary_held';

const askingTypes: readonly string[] = [
  'attendance_review',
  'day_off_requested',
  'sale_mistake_reported',
  'salaries_due',
  'salary_held',
] satisfies AskingType[];

/** What follows the first «:» of a key: the id or the day it is about. */
const subjectOf = (key: string): string => key.slice(key.indexOf(':') + 1);

/**
 * Which notices ask for something already done, so they leave «Por revisar»
 * (board E-F07): a review answered, days off decided, a sale put right, a
 * salary paid or no longer held. The rest ask for nothing, or have their own
 * outcome in `review`.
 */
export const readResolvedNotices = async (
  prisma: Reader,
  notices: { id: string; type: string }[],
): Promise<Set<string>> => {
  const ids = notices
    .filter((notice) => askingTypes.includes(notice.type))
    .map((notice) => notice.id);
  if (ids.length === 0) return new Set();
  const rows = await prisma.notification.findMany({
    where: { id: { in: ids } },
    select: { id: true, type: true, businessEventKey: true },
  });
  const subjects = (type: string) =>
    rows
      .filter((row) => row.type === type)
      .map((row) => subjectOf(row.businessEventKey));
  const [reviews, daysOff, mistakes, held, unpaid] = await Promise.all([
    prisma.attendanceReview.findMany({
      where: {
        sessionId: { in: subjects('attendance_review') },
        decidedAt: null,
        deletedAt: null,
      },
      select: { sessionId: true },
    }),
    prisma.nutritionistDayOff.findMany({
      // Ended while pending: she withdrew it.
      where: {
        id: { in: subjects('day_off_requested') },
        state: 'pending',
        endedAt: null,
      },
      select: { id: true },
    }),
    prisma.paymentMistakeReport.findMany({
      where: {
        id: { in: subjects('sale_mistake_reported') },
        deletedAt: null,
        payment: { state: { not: 'VOIDED' } },
      },
      select: { id: true },
    }),
    prisma.payStatement.findMany({
      where: {
        id: { in: subjects('salary_held') },
        state: 'DRAFT',
        deletedAt: null,
        lines: { some: holdsSalary },
      },
      select: { id: true },
    }),
    // Only when a notice asks for it: every draft is read.
    prisma.payStatement.findMany({
      where: {
        state: 'DRAFT',
        deletedAt: null,
        // A held one was never in the notice; it has its own.
        lines: { none: holdsSalary },
        // The Coordinator's has its own too («Ya puedes pagarle a…»).
        staffMember: { role: { not: 'COORDINATOR' } },
        ...(subjects('salaries_due').length === 0 ? { id: { in: [] } } : {}),
      },
      select: {
        periodStart: true,
        periodEnd: true,
        evaluationId: true,
      },
    }),
  ]);
  const open = new Set([
    ...reviews.map((review) => review.sessionId),
    ...[...daysOff, ...mistakes, ...held].map((row) => row.id),
  ]);
  // The days `approvableOn` gives (pay-statement-rows.ts); an Evaluation is
  // told the morning after its own (salary-reminders.ts).
  const day = (date: Date) => date.toISOString().slice(0, 10);
  const owedOn = (told: string) =>
    unpaid.some((statement) =>
      statement.evaluationId === null
        ? day(statement.periodEnd) <= told
        : day(statement.periodStart) < told,
    );
  const isOpen = (row: (typeof rows)[number]): boolean => {
    const subject = subjectOf(row.businessEventKey);
    return row.type === 'salaries_due' ? owedOn(subject) : open.has(subject);
  };
  return new Set(rows.filter((row) => !isOpen(row)).map((row) => row.id));
};

/**
 * Called right after the change that may resolve them: the notices of these
 * types already done stop counting on every Administrator's bell, as a
 * decided receipt does (`settleReviewNotices`).
 */
export const settleResolvedNotices = async (
  transaction: Prisma.TransactionClient,
  types: AskingType[],
  settledAt: Date,
): Promise<void> => {
  const unread = await transaction.notification.findMany({
    where: {
      type: { in: types },
      readAt: null,
      deletedAt: null,
      createdAt: { gte: notificationCutoff(settledAt), lte: settledAt },
    },
    select: { id: true, type: true },
  });
  const resolved = await readResolvedNotices(transaction, unread);
  if (resolved.size === 0) return;
  await transaction.notification.updateMany({
    where: { id: { in: [...resolved] }, readAt: null },
    data: { readAt: settledAt },
  });
};
