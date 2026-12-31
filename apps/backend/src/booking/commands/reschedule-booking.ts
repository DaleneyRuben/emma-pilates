import { actsForClientsAt } from '../staff-access';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { isInsideCancellationWindow } from '../studio-settings/studio-settings';
import { bookingDuringFreezeMessage } from '../payments/freeze';
import { assertNotHeld, type FindHeldSubscription } from './held-subscription';
import { bookingBeforeStartMessage } from './booking-before-start';
import { assertInsideBookingWindow } from './booking-window';
import { BookingAccessDeniedError } from './create-booking';
import { boliviaWeek } from './bolivia-week';

type BookingForReschedule = {
  id: string;
  clientId: string;
  subscriptionId: string;
  state: 'booked' | 'cancelled' | 'rescheduled';
  /** Where it was moved, while that Booking still stands. */
  movedTo?: { id: string; sessionId: string } | null;
  session: {
    id: string;
    branchId: string;
    startsAt: Date;
    state: 'scheduled' | 'cancelled';
  };
};

type SessionForReschedule = {
  id: string;
  branchId: string;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  state: 'scheduled' | 'cancelled';
};

type RescheduleBookingDependencies = {
  principal: AuthenticatedPrincipal;
  loadBooking(bookingId: string): Promise<BookingForReschedule | null>;
  loadSession(sessionId: string): Promise<SessionForReschedule | null>;
  countLiveBookings(sessionId: string): Promise<number>;
  findApprovedFreeze?(input: {
    clientId: string;
    onDate: Date;
  }): Promise<{ endsOn: Date } | null>;
  findHeldSubscription?: FindHeldSubscription;
  // Only the Subscription that holds the Booking: a next Plan already bought
  // starts later by definition, and must not refuse the move.
  findNotYetStartedSubscription?(input: {
    subscriptionId: string;
    onDate: Date;
  }): Promise<{ startsOn: Date } | null>;
  /** Whether the Subscription that holds the Booking ended before that day. */
  isPlanOver?(input: {
    subscriptionId: string;
    onDate: Date;
  }): Promise<boolean>;
  hasOverlappingBooking(input: {
    clientId: string;
    startsAt: Date;
    endsAt: Date;
  }): Promise<boolean>;
  reschedule(input: {
    bookingId: string;
    targetSessionId: string;
    clientId: string;
    subscriptionId: string;
    rescheduledByAccountId: string;
  }): Promise<{ id: string }>;
  cancellationWindowMinutes(): Promise<number>;
  bookingWindowDays?(): Promise<number>;
  now(): Date;
};

const sameBoliviaWeek = (left: Date, right: Date): boolean =>
  boliviaWeek(left).startsOn.getTime() ===
  boliviaWeek(right).startsOn.getTime();

// A Client acts for herself; staff must act for Clients at the Booking's
// Branch and at the target's (OBS19: checked before telling her its state).
const assertActsForBooking = (
  booking: BookingForReschedule,
  principal: AuthenticatedPrincipal,
): void => {
  const allowed =
    principal.identity.kind === 'client'
      ? principal.identity.clientId === booking.clientId
      : actsForClientsAt(principal, booking.session.branchId);
  if (!allowed) throw new BookingAccessDeniedError();
};

const assertActsAtTarget = (
  target: SessionForReschedule,
  principal: AuthenticatedPrincipal,
): void => {
  if (principal.identity.kind === 'client') return;
  if (!actsForClientsAt(principal, target.branchId)) {
    throw new BookingAccessDeniedError();
  }
};

export const rescheduleBooking = async (
  command: { bookingId: string; targetSessionId: string },
  dependencies: RescheduleBookingDependencies,
): Promise<{ id: string }> => {
  const booking = await dependencies.loadBooking(command.bookingId);

  if (booking === null) throw new BookingAccessDeniedError();
  assertActsForBooking(booking, dependencies.principal);

  // Its answer was lost: the same move again answers what it did (V02-18).
  if (
    booking.state === 'rescheduled' &&
    booking.movedTo?.sessionId === command.targetSessionId
  ) {
    return { id: booking.movedTo.id };
  }

  // OBS19: cancelled meanwhile is a 409 of its own, not an access denial.
  if (booking.state !== 'booked' || booking.session.state !== 'scheduled') {
    throw new Error('Booking is not reschedulable');
  }

  const target = await dependencies.loadSession(command.targetSessionId);

  if (target === null || target.state !== 'scheduled') {
    throw new Error('Target Session is not eligible for Reschedule');
  }

  assertActsAtTarget(target, dependencies.principal);

  const now = dependencies.now();
  if (
    booking.session.startsAt <= now ||
    !isInsideCancellationWindow(
      booking.session.startsAt,
      now,
      await dependencies.cancellationWindowMinutes(),
    )
  ) {
    throw new Error('Booking is outside the Cancellation Window');
  }

  if (
    target.id === booking.session.id ||
    target.startsAt <= now ||
    !sameBoliviaWeek(target.startsAt, booking.session.startsAt)
  ) {
    throw new Error('Target Session is not eligible for Reschedule');
  }

  await assertInsideBookingWindow(
    target.startsAt,
    now,
    dependencies.bookingWindowDays?.bind(dependencies),
  );

  const freeze = dependencies.findApprovedFreeze
    ? await dependencies.findApprovedFreeze({
        clientId: booking.clientId,
        onDate: target.startsAt,
      })
    : null;
  if (freeze !== null) {
    throw new Error(bookingDuringFreezeMessage(freeze.endsOn));
  }
  await assertNotHeld(dependencies.findHeldSubscription, {
    clientId: booking.clientId,
    onDate: target.startsAt,
  });

  const pending = dependencies.findNotYetStartedSubscription
    ? await dependencies.findNotYetStartedSubscription({
        subscriptionId: booking.subscriptionId,
        onDate: target.startsAt,
      })
    : null;
  if (pending !== null) {
    throw new Error(bookingBeforeStartMessage(pending.startsOn));
  }
  if (
    await dependencies.isPlanOver?.({
      subscriptionId: booking.subscriptionId,
      onDate: target.startsAt,
    })
  ) {
    throw new Error('Target Session is not eligible for Reschedule');
  }

  if ((await dependencies.countLiveBookings(target.id)) >= target.capacity) {
    throw new Error('Session is full');
  }

  if (
    await dependencies.hasOverlappingBooking({
      clientId: booking.clientId,
      startsAt: target.startsAt,
      endsAt: target.endsAt,
    })
  ) {
    throw new Error('Client already has an overlapping Booking');
  }

  return dependencies.reschedule({
    bookingId: booking.id,
    targetSessionId: target.id,
    clientId: booking.clientId,
    subscriptionId: booking.subscriptionId,
    rescheduledByAccountId: dependencies.principal.accountId,
  });
};
