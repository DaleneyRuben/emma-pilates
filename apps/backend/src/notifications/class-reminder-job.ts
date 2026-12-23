import type { PrismaClient } from '../generated/prisma/client';
import { retrySerializable } from '../database/retry-serializable';
import { sweepEach } from '../jobs/sweep-each';
import type { NotificationRecorder } from './prisma-notification-store';
import {
  classReminderNotice,
  type ClassReminderBooking,
  type ClassReminderKind,
} from './class-reminders';

type DueReminder = ClassReminderBooking & { kind: ClassReminderKind };

export const createClassReminderJob = (
  prisma: PrismaClient,
  now: () => Date,
  recordNotification: NotificationRecorder,
) => ({
  execute: async (): Promise<{ sent: number }> => {
    const instant = now();
    // The windows of dueClassReminder, in SQL: the hour reminder covers
    // [starts_at − 3 h, starts_at) once the minimum check is done, so a class
    // that check cancels is never announced; the day one [starts_at − 24 h,
    // starts_at − 3 h), for a Booking made before it. Only reminders not yet
    // in the inbox come back, so a sweep with nothing due opens no
    // transaction. A reminder counts as sent even once deleted, as the unique
    // (account, business event key) index does.
    const due = await prisma.$queryRaw<DueReminder[]>`
      SELECT * FROM (
        SELECT booking.id AS "bookingId",
               account.id AS "accountId",
               class_type.name AS "classTypeName",
               session.starts_at AS "startsAt",
               booking.created_at AS "createdAt",
               NOT EXISTS (
                 SELECT 1 FROM booking.bookings AS earlier
                 JOIN booking.sessions AS earlier_session
                   ON earlier_session.id = earlier.session_id
                 LEFT JOIN booking.attendance_records AS attendance
                   ON attendance.booking_id = earlier.id
                 WHERE earlier.client_id = booking.client_id
                   AND earlier.state = 'booked'
                   AND earlier_session.starts_at < session.starts_at
                   AND attendance.outcome IS DISTINCT FROM 'no_show'
               ) AS "isFirstClass",
               session.empty_booking_check_completed_at IS NOT NULL AS "minimumChecked",
               CASE
                 WHEN session.starts_at - interval '3 hours' <= ${instant} THEN
                   CASE WHEN session.empty_booking_check_completed_at IS NOT NULL THEN 'hour' END
                 WHEN booking.created_at < session.starts_at - interval '24 hours' THEN 'day'
               END AS kind
        FROM booking.bookings AS booking
        JOIN booking.sessions AS session ON session.id = booking.session_id
        JOIN booking.class_types AS class_type ON class_type.id = session.class_type_id
        JOIN system.accounts AS account ON account.client_id = booking.client_id
        WHERE booking.state = 'booked'
          AND session.state = 'scheduled'
          AND session.starts_at > ${instant}
          AND session.starts_at - interval '24 hours' <= ${instant}
          AND account.deleted_at IS NULL
      ) AS reminder
      WHERE reminder.kind IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM system.notifications AS notification
          WHERE notification.account_id = reminder."accountId"
            AND notification.business_event_key =
              'class-reminder-' || reminder.kind || ':' || reminder."bookingId"
        )
      ORDER BY reminder."bookingId"`;
    let sent = 0;

    await sweepEach(
      'class_reminders',
      due,
      (row) => row.bookingId,
      async (row) => {
        sent += await retrySerializable(() =>
          prisma.$transaction(
            async (transaction) => {
              // A Booking cancelled since the read hears nothing, nor one
              // whose class moved and awaits its minimum check again.
              const live = await transaction.$queryRaw<unknown[]>`
                SELECT booking.id FROM booking.bookings AS booking
                JOIN booking.sessions AS session ON session.id = booking.session_id
                WHERE booking.id = ${row.bookingId}::uuid
                  AND booking.state = 'booked'
                  AND session.state = 'scheduled'
                  AND (${row.kind} = 'day'
                    OR session.empty_booking_check_completed_at IS NOT NULL)
                FOR UPDATE OF booking`;
              if (live.length === 0) return 0;
              const count = await transaction.notification.count({
                where: {
                  accountId: row.accountId,
                  businessEventKey: `class-reminder-${row.kind}:${row.bookingId}`,
                },
              });
              if (count > 0) return 0;
              await recordNotification(
                transaction,
                classReminderNotice({ ...row, occurredAt: instant }),
              );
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
