import type { PrismaClient } from '../../generated/prisma/client';
import { retrySerializable } from '../../database/retry-serializable';
import { scopedBranchSql } from '../../database/store-review-sql';
import { sweepEach } from '../../jobs/sweep-each';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import {
  attendanceReminderDelayMinutes,
  attendanceReminderNotice,
} from './attendance-reminder';

type DueReminder = {
  sessionId: string;
  accountId: string;
  classTypeName: string;
  branchName: string;
  startsAt: Date;
};

// A Session that ended more than a day ago is past reminding: the first
// sweep after the release must not push every old class at once.
const lookbackHours = 24;

// A taught Session (scheduled, someone booked) whose live Bookings have no
// Attendance yet. The column, not the inbox, makes it send once.
const stillDue = `
  session.state = 'scheduled'
  AND session.attendance_reminder_sent_at IS NULL
  AND EXISTS (
    SELECT 1 FROM booking.bookings AS booking
    WHERE booking.session_id = session.id AND booking.state = 'booked'
  )
  AND NOT EXISTS (
    SELECT 1 FROM booking.bookings AS booking
    JOIN booking.attendance_records AS attendance ON attendance.booking_id = booking.id
    WHERE booking.session_id = session.id AND booking.state = 'booked'
  )`;

export const createAttendanceReminderJob = (
  prisma: PrismaClient,
  now: () => Date,
  recordNotification: NotificationRecorder,
) => ({
  execute: async (): Promise<{ sent: number }> => {
    const instant = now();
    const endedBy = new Date(
      instant.getTime() - attendanceReminderDelayMinutes * 60_000,
    );
    const endedAfter = new Date(instant.getTime() - lookbackHours * 3_600_000);
    const due = await prisma.$queryRawUnsafe<DueReminder[]>(
      `SELECT session.id AS "sessionId",
              account.id AS "accountId",
              class_type.name AS "classTypeName",
              branch.name AS "branchName",
              session.starts_at AS "startsAt"
       FROM booking.sessions AS session
       JOIN booking.class_types AS class_type ON class_type.id = session.class_type_id
       JOIN booking.branches AS branch ON branch.id = session.branch_id
       JOIN system.accounts AS account
         ON account.staff_member_id = session.trainer_staff_member_id
       WHERE session.ends_at <= $1
         AND session.ends_at > $2
         AND account.deleted_at IS NULL
         AND account.disabled_at IS NULL
         AND ${stillDue}
         AND ${scopedBranchSql('session.branch_id')}
       ORDER BY session.id`,
      endedBy,
      endedAfter,
    );
    let sent = 0;

    await sweepEach(
      'attendance_reminders',
      due,
      (row) => row.sessionId,
      async (row) => {
        sent += await retrySerializable(() =>
          prisma.$transaction(
            async (transaction) => {
              // Attendance saved or a cancellation since the read: no push.
              const live = await transaction.$queryRawUnsafe<unknown[]>(
                `SELECT session.id FROM booking.sessions AS session
                 WHERE session.id = $1::uuid AND ${stillDue}
                 FOR UPDATE OF session`,
                row.sessionId,
              );
              if (live.length === 0) return 0;
              await recordNotification(
                transaction,
                attendanceReminderNotice({ ...row, occurredAt: instant }),
              );
              await transaction.session.update({
                where: { id: row.sessionId },
                data: { attendanceReminderSentAt: instant },
              });
              return 1;
            },
            { isolationLevel: 'Serializable' },
          ),
        );
      },
    );

    return { sent };
  },
});
