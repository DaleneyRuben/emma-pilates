import type { PrismaClient } from '../../generated/prisma/client';
import { retrySerializable } from '../../database/retry-serializable';
import { redraftTrainerPayOfSession } from '../../back-office/payroll/trainer-statement-redraft';
import { settleResolvedNotices } from '../../notifications/resolved-notices';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import { AdministrationError } from '../administration/administration-errors';
import {
  answerChange,
  reopenChange,
  type ReviewAnswer,
} from './attendance-review-answers';

export type AttendanceReviewItem = {
  reviewId: string;
  sessionId: string;
  classTypeName: string;
  branchName: string;
  trainerName: string;
  startsAt: Date;
  attendedClientNames: string[];
  openedAt: Date;
  answer: ReviewAnswer | null;
  decidedAt: Date | null;
};

export type AttendanceReviews = {
  list: (principal: AuthenticatedPrincipal) => Promise<AttendanceReviewItem[]>;
  answer: (
    reviewId: string,
    answer: ReviewAnswer,
    principal: AuthenticatedPrincipal,
  ) => Promise<void>;
  reopen: (
    reviewId: string,
    principal: AuthenticatedPrincipal,
  ) => Promise<void>;
};

const answeredShownDays = 31;
const day = 24 * 60 * 60 * 1_000;

const answerOf = (value: string | null): ReviewAnswer | null =>
  value === 'someone_attended' || value === 'nobody_attended' ? value : null;

// Staff usability scenario 6: the Administrator's «Asistencia por revisar»:
// the open reviews first, then the answers of the last month, so a mistaken
// one can be reopened.
export const createPrismaAttendanceReviews = (
  prisma: PrismaClient,
  now: () => Date = () => new Date(),
): AttendanceReviews => {
  const change = (
    reviewId: string,
    principal: AuthenticatedPrincipal,
    apply: (
      transaction: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0],
      review: {
        id: string;
        sessionId: string;
        answer: ReviewAnswer | null;
        paid: boolean;
      },
      instant: Date,
    ) => Promise<void>,
  ) =>
    retrySerializable(() =>
      prisma.$transaction(
        async (transaction) => {
          const review = await transaction.attendanceReview.findFirst({
            where: { id: reviewId, deletedAt: null },
            select: {
              id: true,
              sessionId: true,
              answer: true,
              session: {
                select: { trainerStaffMemberId: true, startsAt: true },
              },
            },
          });
          if (review === null) {
            const { identity } = principal;
            throw new AdministrationError(
              identity.kind === 'staff' && identity.role === 'administrator'
                ? 'attendance_review_not_found'
                : 'administration_access_denied',
            );
          }
          const classDay = boliviaDate(review.session.startsAt);
          const paid = await transaction.payStatement.findFirst({
            where: {
              staffMemberId: review.session.trainerStaffMemberId,
              state: 'APPROVED',
              deletedAt: null,
              periodStart: { lte: classDay },
              periodEnd: { gt: classDay },
            },
            select: { id: true },
          });
          await apply(
            transaction,
            {
              id: review.id,
              sessionId: review.sessionId,
              answer: answerOf(review.answer),
              paid: paid !== null,
            },
            now(),
          );
          return review.sessionId;
        },
        { isolationLevel: 'Serializable' },
      ),
    ).then((sessionId) =>
      // The answer decides what the class pays (tester, round 4).
      redraftTrainerPayOfSession(prisma, sessionId, now()),
    );

  return {
    list: async (principal) => {
      answerChange(
        principal,
        { answer: null, paid: false },
        'someone_attended',
      );
      const since = new Date(now().getTime() - answeredShownDays * day);
      const rows = await prisma.attendanceReview.findMany({
        where: {
          deletedAt: null,
          OR: [{ answer: null }, { decidedAt: { gte: since } }],
        },
        orderBy: [{ openedAt: 'desc' }, { id: 'asc' }],
        select: {
          id: true,
          sessionId: true,
          openedAt: true,
          answer: true,
          decidedAt: true,
          session: {
            select: {
              startsAt: true,
              classType: { select: { name: true } },
              branch: { select: { name: true } },
              trainer: { select: { name: true } },
              bookings: {
                where: {
                  state: 'BOOKED',
                  attendanceRecord: { outcome: 'ATTENDED' },
                },
                orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
                select: { client: { select: { name: true } } },
              },
            },
          },
        },
      });
      const items = rows.map((row): AttendanceReviewItem => ({
        reviewId: row.id,
        sessionId: row.sessionId,
        classTypeName: row.session.classType.name,
        branchName: row.session.branch.name,
        trainerName: row.session.trainer.name,
        startsAt: row.session.startsAt,
        attendedClientNames: row.session.bookings.map((b) => b.client.name),
        openedAt: row.openedAt,
        answer: answerOf(row.answer),
        decidedAt: row.decidedAt,
      }));
      return [
        ...items.filter((item) => item.answer === null),
        ...items.filter((item) => item.answer !== null),
      ];
    },

    answer: (reviewId, answer, principal) =>
      change(reviewId, principal, async (transaction, review, instant) => {
        if (answerChange(principal, review, answer) === 'nothing') return;
        await transaction.attendanceReview.update({
          where: { id: review.id },
          data: {
            answer,
            decidedByAccountId: principal.accountId,
            decidedAt: instant,
          },
        });
        await settleResolvedNotices(
          transaction,
          ['attendance_review'],
          instant,
        );
      }),

    reopen: (reviewId, principal) =>
      change(reviewId, principal, async (transaction, review, instant) => {
        if (reopenChange(principal, review) === 'nothing') return;
        await transaction.attendanceReview.update({
          where: { id: review.id },
          data: { deletedAt: instant },
        });
        await transaction.attendanceReview.create({
          data: { sessionId: review.sessionId, openedAt: instant },
        });
      }),
  };
};
