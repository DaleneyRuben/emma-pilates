import type { NewNotification } from '../../notifications/prisma-notification-store';
import { boliviaDate } from '../../time/bolivia-time';
import { civilListDate, clockOf, listMoment } from '../../time/list-moment';
import { isInsideCancellationWindow } from '../studio-settings/studio-settings';

// The class notices a Client receives (idea 6, owner 2026-12-23): the title
// says which class it is, always with its Bolivia day because the notice
// stays in the inbox after it, and the message is one or two short sentences.

type ClassFacts = {
  accountId: string;
  classTypeName: string;
  startsAt: Date;
  occurredAt: Date;
};

/** What the cancelled class was to her: a plan's class, her Guest Pass, or a wait. */
export type CancelledClassHolder = BookedClassHolder | 'waitlist';

/** What pays for a booked class. */
export type BookedClassHolder = 'plan' | 'guest_pass';

/** Selects what `holderOf` reads: a Guest Pass funds its own Subscription. */
export const holderSelect = {
  guestPasses: { where: { deletedAt: null }, select: { id: true } },
} as const;

export const holderOf = (subscription: {
  guestPasses: unknown[];
}): BookedClassHolder =>
  subscription.guestPasses.length > 0 ? 'guest_pass' : 'plan';

const outcomes: Record<CancelledClassHolder, string> = {
  plan: 'La clase volvió a tu plan.',
  guest_pass: 'Tu clase de invitada sigue disponible.',
  waitlist: 'Estabas en la lista de espera.',
};

export const classCancelledNotice = (
  facts: ClassFacts & {
    sessionId: string;
    holder: CancelledClassHolder;
    belowMinimum: boolean;
  },
): NewNotification => ({
  accountId: facts.accountId,
  category: 'booking_schedule',
  type: 'session_cancelled',
  businessEventKey: `session-cancelled:${facts.sessionId}`,
  title: `Clase cancelada: ${listMoment(facts.startsAt)}`,
  message: [
    `${facts.classTypeName}.`,
    // Whoever only waited had no class to lose, so she reads no reason.
    ...(facts.belowMinimum && facts.holder !== 'waitlist'
      ? ['No llegó al mínimo.']
      : []),
    outcomes[facts.holder],
  ].join(' '),
  destination: { type: 'session', id: facts.sessionId },
  occurredAt: facts.occurredAt,
});

/** What cancelling costs once the Cancellation Window is open. */
const lateCancellationCost = (holder: BookedClassHolder): string =>
  holder === 'guest_pass'
    ? 'Si cancelas ahora, pierdes tu clase de invitada.'
    : 'Si cancelas ahora, se descuenta la clase.';

// Booking ADR-0016: until the Cancellation Window opens the class returns to
// her; from then on cancelling spends it, and a guest has no other.
const cancellationAdvice = (
  startsAt: Date,
  now: Date,
  cancellationWindowMinutes: number,
  holder: BookedClassHolder,
): string => {
  if (isInsideCancellationWindow(startsAt, now, cancellationWindowMinutes)) {
    return lateCancellationCost(holder);
  }
  const deadline = new Date(
    startsAt.getTime() - cancellationWindowMinutes * 60_000,
  );
  const day = boliviaDate(deadline);
  return day.getTime() === boliviaDate(startsAt).getTime()
    ? `Si no puedes, cancela hasta las ${clockOf(deadline)} de ese día.`
    : `Si no puedes, cancela hasta las ${clockOf(deadline)} del ${civilListDate(day)}.`;
};

export const waitlistPlaceNotice = (
  facts: ClassFacts & {
    waitlistEntryId: string;
    bookingId: string;
    now: Date;
    cancellationWindowMinutes: number;
    holder: BookedClassHolder;
  },
): NewNotification => ({
  accountId: facts.accountId,
  category: 'booking_schedule',
  type: 'waitlist_promoted',
  businessEventKey: `waitlist-promoted:${facts.waitlistEntryId}`,
  title: `Ya tienes lugar: ${listMoment(facts.startsAt)}`,
  message: `${facts.classTypeName}. ${cancellationAdvice(
    facts.startsAt,
    facts.now,
    facts.cancellationWindowMinutes,
    facts.holder,
  )}`,
  destination: { type: 'booking', id: facts.bookingId },
  occurredAt: facts.occurredAt,
});

/** V02-12 (owner, 2026-12-30): what the studio booked or cancelled for her. */
export const studioBookingNotice = (
  facts: ClassFacts & {
    bookingId: string;
    sessionId: string;
    happened: 'made' | 'cancelled';
  },
): NewNotification => ({
  accountId: facts.accountId,
  category: 'booking_schedule',
  occurredAt: facts.occurredAt,
  message: `${facts.classTypeName}, ${listMoment(facts.startsAt)}.`,
  ...(facts.happened === 'made'
    ? {
        type: 'booking_made_by_studio',
        businessEventKey: `booking-made-by-studio:${facts.bookingId}`,
        title: 'Te reservamos una clase',
        destination: { type: 'booking', id: facts.bookingId },
      }
    : {
        type: 'booking_cancelled_by_studio',
        businessEventKey: `booking-cancelled-by-studio:${facts.bookingId}`,
        title: 'Cancelamos tu reserva',
        destination: { type: 'session', id: facts.sessionId },
      }),
});
