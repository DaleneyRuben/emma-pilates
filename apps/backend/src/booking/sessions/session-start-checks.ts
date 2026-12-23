import type { NewNotification } from '../../notifications/prisma-notification-store';
import { listMoment } from '../../time/list-moment';

// The one-time Minimum Bookings check falls due at the lead time in Studio
// Settings (3 hours, ADR-0007). A check missed while the worker was down
// stays due after the Session starts (decision §19.19), so a restarted
// worker settles it as it would have on time.
export const isMinimumBookingsCheckDue = (
  session: { startsAt: Date },
  now: Date,
  leadMinutes: number,
): boolean =>
  now.getTime() >= session.startsAt.getTime() - leadMinutes * 60_000;

// A missed check never cancels a class that has started with someone booked:
// she may be in the room, and attendance is marked during or after the class
// (decision §19.19). A started class with nobody booked is cancelled.
export const keepsStartedClass = (
  session: { startsAt: Date; bookings: unknown[] },
  now: Date,
): boolean => now >= session.startsAt && session.bookings.length > 0;

export const minimumNotMetTrainerNotice = (facts: {
  accountId: string;
  sessionId: string;
  classTypeName: string;
  startsAt: Date;
  minimumBookings: number;
  /** Live Bookings when it was cancelled; 0 reads «no tuvo reservas». */
  bookedCount: number;
  occurredAt: Date;
}): NewNotification => ({
  accountId: facts.accountId,
  category: 'booking_schedule',
  type: 'session_cancelled',
  businessEventKey: `session-cancelled:${facts.sessionId}`,
  title: 'Clase cancelada',
  // BG-3 (board E-F06): one short line, never a pay word (§5).
  message: `Se canceló ${facts.classTypeName} del ${listMoment(facts.startsAt)}: ${
    facts.bookedCount === 0
      ? 'no tuvo reservas'
      : 'no llegó al mínimo de reservas'
  }.`,
  destination: { type: 'trainer_schedule', id: null },
  occurredAt: facts.occurredAt,
});
