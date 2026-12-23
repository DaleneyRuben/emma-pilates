import type { PrismaClient } from '../../generated/prisma/client';
import { AttendanceOutcome, BookingState } from '../../generated/prisma/enums';
import type { NewNotification } from '../../notifications/prisma-notification-store';
import { googleReviewCopy, lifecycleCopy } from './first-90-days-copy';

type Visit = {
  session: {
    branch: { id: string; reviewUrl: string | null; archivedAt: Date | null };
  };
};

/**
 * The Branch where she had most classes, the latest one if they tie, when it
 * has a link for reviews. Never another Branch: she would review a place she
 * hardly knows.
 */
export const reviewBranchOf = (
  /** Her classes, the latest first. */
  visits: readonly Visit[],
): string | null => {
  const classes = new Map<string, number>();
  for (const { session } of visits)
    classes.set(session.branch.id, (classes.get(session.branch.id) ?? 0) + 1);
  const most = Math.max(0, ...classes.values());
  const hers = visits.find(
    ({ session }) => classes.get(session.branch.id) === most,
  )?.session.branch;
  return hers === undefined ||
    hers.reviewUrl === null ||
    hers.archivedAt !== null
    ? null
    : hers.id;
};

export const findReviewBranch = async (
  prisma: PrismaClient,
  clientId: string,
  now: Date,
): Promise<string | null> =>
  reviewBranchOf(
    await prisma.booking.findMany({
      where: {
        clientId,
        state: BookingState.BOOKED,
        session: { startsAt: { lt: now } },
        NOT: {
          attendanceRecord: { is: { outcome: AttendanceOutcome.NO_SHOW } },
        },
      },
      orderBy: [{ session: { startsAt: 'desc' } }, { id: 'asc' }],
      select: {
        session: {
          select: {
            branch: { select: { id: true, reviewUrl: true, archivedAt: true } },
          },
        },
      },
    }),
  );

/**
 * «Tu primer mes» with a button that opens the studio's Google page (idea 16,
 * owner 2026-12-23). It has its own type: an app that does not know it shows
 * the text and no button, and the app reads the link from the Branch.
 */
export const googleReviewNotification = (
  client: { clientId: string; accountId: string },
  branchId: string,
  occurredAt: Date,
): NewNotification => ({
  accountId: client.accountId,
  category: 'reminder',
  type: 'google_review',
  // The key of the notice it takes the place of, so she gets one of the two.
  businessEventKey: `lifecycle:day_30:${client.clientId}`,
  title: lifecycleCopy.day_30.title,
  message: googleReviewCopy,
  destination: { type: 'branch', id: branchId },
  occurredAt,
});
