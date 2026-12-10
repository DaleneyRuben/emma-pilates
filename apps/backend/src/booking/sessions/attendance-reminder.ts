import type { NewNotification } from '../../notifications/prisma-notification-store';
import { boliviaDate } from '../../time/bolivia-time';
import { clockOf, listMoment } from '../../time/list-moment';

// Staff usability 1.1 (owner, 2026-12-05): 30 minutes after a Session ends
// without Attendance, its Trainer hears it once. The destination carries the
// Session so the app can open its attendance; older builds open the agenda.
export const attendanceReminderDelayMinutes = 30;

// BG-3 (board I15, OQ-8): «de hoy, 08:00» on the class's own Bolivia day,
// «del vie 27 nov, 08:00» once the reminder lands on a later one.
const whenOf = (startsAt: Date, occurredAt: Date): string =>
  boliviaDate(startsAt).getTime() === boliviaDate(occurredAt).getTime()
    ? `de hoy, ${clockOf(startsAt)}`
    : `del ${listMoment(startsAt)}`;

export const attendanceReminderNotice = (facts: {
  accountId: string;
  sessionId: string;
  classTypeName: string;
  branchName: string;
  startsAt: Date;
  occurredAt: Date;
}): NewNotification => ({
  accountId: facts.accountId,
  category: 'reminder',
  type: 'attendance_reminder',
  businessEventKey: `attendance-reminder:${facts.sessionId}`,
  title: 'Falta tomar asistencia',
  message: `${facts.classTypeName} ${whenOf(facts.startsAt, facts.occurredAt)} · ${facts.branchName}.`,
  destination: { type: 'trainer_schedule', id: facts.sessionId },
  occurredAt: facts.occurredAt,
});
