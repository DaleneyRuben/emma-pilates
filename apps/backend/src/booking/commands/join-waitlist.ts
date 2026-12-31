import { actsForClientsAt } from '../staff-access';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { isInsideCancellationWindow } from '../studio-settings/studio-settings';
import { bookingDuringFreezeMessage } from '../payments/freeze';
import { assertNotHeld, type FindHeldSubscription } from './held-subscription';
import { bookingBeforeStartMessage } from './booking-before-start';
import { assertInsideBookingWindow } from './booking-window';
import { NoEligibleSubscriptionError } from './no-eligible-subscription';
import {
  BookingAccessDeniedError,
  type BookableSubscription,
} from './create-booking';

/** The waitlist closes with the Cancellation Window (audit V02-06): a reason of its own. */
export class WaitlistClosedError extends BookingAccessDeniedError {
  override message = 'Waitlist is closed';
}

type SessionForWaitlist = {
  id: string;
  branchId: string;
  startsAt: Date;
  capacity: number;
  state: 'scheduled' | 'cancelled';
};

type JoinWaitlistDependencies = {
  principal: AuthenticatedPrincipal;
  loadSession(sessionId: string): Promise<SessionForWaitlist | null>;
  countLiveBookings(sessionId: string): Promise<number>;
  findEligibleSubscription(input: {
    clientId: string;
    onDate: Date;
  }): Promise<BookableSubscription | null>;
  findApprovedFreeze?(input: {
    clientId: string;
    onDate: Date;
  }): Promise<{ endsOn: Date } | null>;
  findHeldSubscription?: FindHeldSubscription;
  findNotYetStartedSubscription?(input: {
    clientId: string;
    onDate: Date;
  }): Promise<{ startsOn: Date } | null>;
  findPlanEndBefore?(input: {
    clientId: string;
    onDate: Date;
  }): Promise<Date | null>;
  hasLiveBooking(input: {
    sessionId: string;
    clientId: string;
  }): Promise<boolean>;
  hasActiveEntry(input: {
    sessionId: string;
    clientId: string;
  }): Promise<boolean>;
  create(input: {
    sessionId: string;
    clientId: string;
    joinedByAccountId: string;
  }): Promise<{ id: string }>;
  cancellationWindowMinutes(): Promise<number>;
  bookingWindowDays?(): Promise<number>;
  now(): Date;
};

type JoinWaitlistCommand = {
  sessionId: string;
  clientId?: string;
};

const resolveClientId = (
  command: JoinWaitlistCommand,
  session: SessionForWaitlist,
  principal: AuthenticatedPrincipal,
): string => {
  if (principal.identity.kind === 'client') {
    if (
      command.clientId !== undefined &&
      command.clientId !== principal.identity.clientId
    ) {
      throw new BookingAccessDeniedError();
    }

    return principal.identity.clientId;
  }

  if (
    command.clientId === undefined ||
    !actsForClientsAt(principal, session.branchId)
  ) {
    throw new BookingAccessDeniedError();
  }

  return command.clientId;
};

export const joinWaitlist = async (
  command: JoinWaitlistCommand,
  dependencies: JoinWaitlistDependencies,
): Promise<{ id: string }> => {
  const session = await dependencies.loadSession(command.sessionId);

  if (session === null || session.state !== 'scheduled') {
    throw new BookingAccessDeniedError();
  }

  const clientId = resolveClientId(command, session, dependencies.principal);
  if (
    isInsideCancellationWindow(
      session.startsAt,
      dependencies.now(),
      await dependencies.cancellationWindowMinutes(),
    )
  ) {
    throw new WaitlistClosedError();
  }
  await assertInsideBookingWindow(
    session.startsAt,
    dependencies.now(),
    dependencies.bookingWindowDays?.bind(dependencies),
  );
  const freeze = dependencies.findApprovedFreeze
    ? await dependencies.findApprovedFreeze({
        clientId,
        onDate: session.startsAt,
      })
    : null;
  if (freeze !== null) {
    throw new Error(bookingDuringFreezeMessage(freeze.endsOn));
  }
  await assertNotHeld(dependencies.findHeldSubscription, {
    clientId,
    onDate: session.startsAt,
  });

  if ((await dependencies.countLiveBookings(session.id)) < session.capacity) {
    throw new Error('Session has capacity');
  }

  const subscription = await dependencies.findEligibleSubscription({
    clientId,
    onDate: session.startsAt,
  });

  if (subscription === null) {
    const pending = dependencies.findNotYetStartedSubscription
      ? await dependencies.findNotYetStartedSubscription({
          clientId,
          onDate: session.startsAt,
        })
      : null;
    if (pending !== null) {
      throw new Error(bookingBeforeStartMessage(pending.startsOn));
    }
    throw new NoEligibleSubscriptionError(
      await dependencies.findPlanEndBefore?.({
        clientId,
        onDate: session.startsAt,
      }),
    );
  }

  if (await dependencies.hasLiveBooking({ sessionId: session.id, clientId })) {
    throw new Error('Client already has a Booking');
  }

  if (await dependencies.hasActiveEntry({ sessionId: session.id, clientId })) {
    throw new Error('Client already has an active Waitlist Entry');
  }

  return dependencies.create({
    sessionId: session.id,
    clientId,
    joinedByAccountId: dependencies.principal.accountId,
  });
};
