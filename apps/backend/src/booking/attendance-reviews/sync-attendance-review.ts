import type { Prisma } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { boliviaDate } from '../../time/bolivia-time';
import { listMoment } from '../../time/list-moment';
import { reviewChange } from './attendance-review-rules';

// Staff usability scenario 6: run inside the transaction that saved the
// attendance or changed an arrival. It opens the Session's review and tells
// the Administrators, or withdraws it once the Trainer and the front desk
// agree. Only a class under a pay rule where attendance counts (2026-12-09
// on) is ever reviewed.
export const syncAttendanceReview = async (
  transaction: Prisma.TransactionClient,
  sessionId: string,
  now: Date,
  recordNotification: NotificationRecorder,
): Promise<void> => {
  const session = await transaction.session.findUniqueOrThrow({
    where: { id: sessionId },
    select: {
      startsAt: true,
      classType: { select: { name: true } },
      trainer: { select: { name: true } },
      bookings: {
        where: { state: 'BOOKED' },
        select: {
          attendanceRecord: { select: { outcome: true } },
          arrivals: { where: { deletedAt: null }, select: { id: true } },
        },
      },
      attendanceReviews: {
        where: { deletedAt: null },
        select: { id: true, answer: true },
      },
    },
  });
  const rule = await transaction.payRateRule.findFirst({
    where: { effectiveFrom: { lte: boliviaDate(session.startsAt) } },
    orderBy: { effectiveFrom: 'desc' },
    select: { nobodyAttendedPercent: true },
  });
  if (rule?.nobodyAttendedPercent == null) return;

  const live = session.attendanceReviews[0] ?? null;
  const change = reviewChange(
    {
      saved: session.bookings.some((b) => b.attendanceRecord !== null),
      attended: session.bookings.filter(
        (b) => b.attendanceRecord?.outcome === 'ATTENDED',
      ).length,
      arrived: session.bookings.filter((b) => b.arrivals.length > 0).length,
    },
    live === null ? null : { answered: live.answer !== null },
  );
  if (change === 'keep') return;
  if (change === 'close') {
    await transaction.attendanceReview.update({
      where: { id: live.id },
      data: { deletedAt: now },
    });
    return;
  }
  // One notice per Session however often «Llegó» is toggled (PR #445
  // follow-up): a reopened review is a duplicate the store skips.
  const businessEventKey = `attendance-review-session:${sessionId}`;
  // AFT-035: toggling «Llegó» and «Deshacer» reopens the review the toggle
  // withdrew, never answered, instead of opening one more. Its notice went out
  // already; the store skips it for everyone but an Administrator who joined since.
  const withdrawn = await transaction.attendanceReview.findFirst({
    where: { sessionId, deletedAt: { not: null }, answer: null },
    orderBy: [{ deletedAt: 'desc' }, { id: 'desc' }],
    select: { id: true, deletedAt: true },
  });
  if (withdrawn === null) {
    await transaction.attendanceReview.create({
      data: { sessionId, openedAt: now },
      select: { id: true },
    });
  } else {
    await transaction.attendanceReview.update({
      where: { id: withdrawn.id },
      data: { deletedAt: null },
    });
    // Withdrawn, it stopped counting on the bell; it asks again.
    await transaction.notification.updateMany({
      where: { businessEventKey, readAt: { gte: withdrawn.deletedAt! } },
      data: { readAt: null },
    });
  }
  const administrators = await transaction.account.findMany({
    where: {
      activatedAt: { not: null },
      disabledAt: null,
      deletedAt: null,
      staffMember: { role: 'ADMINISTRATOR', deletedAt: null },
    },
    select: { id: true },
  });
  for (const administrator of administrators) {
    await recordNotification(transaction, {
      accountId: administrator.id,
      category: 'announcement',
      type: 'attendance_review',
      businessEventKey,
      title: 'Asistencia por revisar',
      message: `${session.trainer.name.split(' ')[0]} marcó asistencia y recepción no: ${session.classType.name}, ${listMoment(session.startsAt)}.`,
      destination: { type: 'attendance_review', id: sessionId },
      occurredAt: now,
    });
  }
};
