import type { NewNotification } from '../../notifications/prisma-notification-store';
import { listMoment } from '../../time/list-moment';

// Staff usability 1.1 (owner, 2026-12-05): 30 minutes after a Session ends
// without Attendance, its Trainer hears it once. The destination carries the
// Session so the app can open its attendance; older builds open the agenda.
export const attendanceReminderDelayMinutes = 30;

export const attendanceReminderNotice = (facts: {
  accountId: string;
  sessionId: string;
  classTypeName: string;
  startsAt: Date;
  occurredAt: Date;
}): NewNotification => ({
  accountId: facts.accountId,
  category: 'reminder',
  type: 'attendance_reminder',
  businessEventKey: `attendance-reminder:${facts.sessionId}`,
  title: 'Falta tomar asistencia',
  message: `Falta tomar asistencia de ${facts.classTypeName} del ${listMoment(facts.startsAt)}.`,
  destination: { type: 'trainer_schedule', id: facts.sessionId },
  occurredAt: facts.occurredAt,
});
