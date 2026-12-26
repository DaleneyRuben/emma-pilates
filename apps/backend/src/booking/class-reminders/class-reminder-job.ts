import { readCurrentStudioSettings } from '../studio-settings/prisma-studio-settings';
import type { PrismaClient } from '../../generated/prisma/client';
import { retrySerializable } from '../../database/retry-serializable';
import { sweepEach } from '../../jobs/sweep-each';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import {
  classReminderNotice,
  dueClassReminder,
  type ClassReminderBooking,
  type ReminderTiming,
} from './class-reminders';

type Candidate = ReminderTiming & {
  bookingId: string;
  daySent: boolean;
  hourSent: boolean;
};

export const createClassReminderJob = (
  prisma: PrismaClient,
  now: () => Date,
  recordNotification: NotificationRecorder,
) => ({
  execute: async (): Promise<{ sent: number }> => {
    const instant = now();
    const settings = await readCurrentStudioSettings(prisma);
    const dueKind = (booking: ReminderTiming) =>
      dueClassReminder(
        booking,
        instant,
        settings.minimumBookingsCheckLeadMinutes,
      );
    // Every reminder falls within the 24 hours before its class. One counts
    // as sent even once deleted, as the unique (account, business event key)
    // index does, so a sweep with nothing due opens no transaction.
    // The minimum check never runs on the store review side, so its classes
    // do not wait for one.
    const candidates = await prisma.$queryRaw<Candidate[]>`
      SELECT booking.id AS "bookingId",
             session.starts_at AS "startsAt",
             booking.created_at AS "createdAt",
             (session.empty_booking_check_completed_at IS NOT NULL OR branch.store_review) AS "minimumChecked",
             EXISTS (
               SELECT 1 FROM system.notifications AS notification
               WHERE notification.account_id = account.id
                 AND notification.business_event_key = 'class-reminder-day:' || booking.id
             ) AS "daySent",
             EXISTS (
               SELECT 1 FROM system.notifications AS notification
               WHERE notification.account_id = account.id
                 AND notification.business_event_key = 'class-reminder-hour:' || booking.id
             ) AS "hourSent"
      FROM booking.bookings AS booking
      JOIN booking.sessions AS session ON session.id = booking.session_id
      JOIN booking.branches AS branch ON branch.id = session.branch_id
      JOIN system.accounts AS account ON account.client_id = booking.client_id
      WHERE booking.state = 'booked'
        AND session.state = 'scheduled'
        AND session.starts_at > ${instant}
        AND session.starts_at - interval '24 hours' <= ${instant}
        AND account.deleted_at IS NULL
      ORDER BY booking.id`;
    const due = candidates.filter((booking) => {
      const kind = dueKind(booking);
      return kind === 'day'
        ? !booking.daySent
        : kind === 'hour' && !booking.hourSent;
    });
    let sent = 0;

    await sweepEach(
      'class_reminders',
      due,
      ({ bookingId }) => bookingId,
      async ({ bookingId }) => {
        sent += await retrySerializable(() =>
          prisma.$transaction(
            async (transaction) => {
              // Read again: a Booking cancelled since the sweep hears nothing,
              // and a class moved since is announced at its new time, if due.
              const [booking] = await transaction.$queryRaw<
                ClassReminderBooking[]
              >`
                SELECT booking.id AS "bookingId",
                       account.id AS "accountId",
                       class_type.name AS "classTypeName",
                       session.starts_at AS "startsAt",
                       booking.created_at AS "createdAt",
                       (session.empty_booking_check_completed_at IS NOT NULL OR branch.store_review) AS "minimumChecked",
                       CASE WHEN EXISTS (
                         SELECT 1 FROM booking.guest_passes AS pass
                         WHERE pass.courtesy_subscription_id = booking.subscription_id
                           AND pass.deleted_at IS NULL
                       ) THEN 'guest_pass' ELSE 'plan' END AS holder,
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
                       ) AS "isFirstClass"
                FROM booking.bookings AS booking
                JOIN booking.sessions AS session ON session.id = booking.session_id
                JOIN booking.branches AS branch ON branch.id = session.branch_id
                JOIN booking.class_types AS class_type ON class_type.id = session.class_type_id
                JOIN system.accounts AS account ON account.client_id = booking.client_id
                WHERE booking.id = ${bookingId}::uuid
                  AND booking.state = 'booked'
                  AND session.state = 'scheduled'
                  AND account.deleted_at IS NULL
                FOR UPDATE OF booking`;
              const kind = booking === undefined ? null : dueKind(booking);
              if (booking === undefined || kind === null) return 0;
              const count = await transaction.notification.count({
                where: {
                  accountId: booking.accountId,
                  businessEventKey: `class-reminder-${kind}:${bookingId}`,
                },
              });
              if (count > 0) return 0;
              await recordNotification(
                transaction,
                classReminderNotice({
                  ...booking,
                  kind,
                  cancellationWindowMinutes: settings.cancellationWindowMinutes,
                  occurredAt: instant,
                }),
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
