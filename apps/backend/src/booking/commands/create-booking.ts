import { actsForClientsAt } from '../staff-access';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { bookingDuringFreezeMessage } from '../payments/freeze';
import { assertNotHeld, type FindHeldSubscription } from './held-subscription';

import { bookingBeforeStartMessage } from './booking-before-start';
import { assertInsideBookingWindow } from './booking-window';
import { NoEligibleSubscriptionError } from './no-eligible-subscription';

export class BookingAccessDeniedError extends Error {
  constructor() {
    super('Booking access is denied');
  }
}

type SessionForBooking = {
  id: string;
  branchId: string;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  state: 'scheduled' | 'cancelled';
};

// The Subscription a Booking spends. Booking ADR-0016: no weekly cap.
export type BookableSubscription = { id: string };

type CreateBookingDependencies = {
  principal: AuthenticatedPrincipal;
  loadSession(sessionId: string): Promise<SessionForBooking | null>;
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
  hasOverlappingBooking(input: {
    clientId: string;
    startsAt: Date;
    endsAt: Date;
  }): Promise<boolean>;
  create(input: {
    sessionId: string;
    clientId: string;
    subscriptionId: string;
    createdByAccountId: string;
  }): Promise<{ id: string }>;
  bookingWindowDays?(): Promise<number>;
  now(): Date;
};

type CreateBookingCommand = {
  sessionId: string;
  clientId?: string;
};

const resolveClientId = (
  command: CreateBookingCommand,
  session: SessionForBooking,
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

export const createBooking = async (
  command: CreateBookingCommand,
  dependencies: CreateBookingDependencies,
): Promise<{ id: string }> => {
  const session = await dependencies.loadSession(command.sessionId);

  if (
    session === null ||
    session.state !== 'scheduled' ||
    session.startsAt <= dependencies.now()
  ) {
    throw new BookingAccessDeniedError();
  }

  const clientId = resolveClientId(command, session, dependencies.principal);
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

  if ((await dependencies.countLiveBookings(session.id)) >= session.capacity) {
    throw new Error('Session is full');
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

  if (
    await dependencies.hasOverlappingBooking({
      clientId,
      startsAt: session.startsAt,
      endsAt: session.endsAt,
    })
  ) {
    throw new Error('Client already has an overlapping Booking');
  }

  return dependencies.create({
    sessionId: session.id,
    clientId,
    subscriptionId: subscription.id,
    createdByAccountId: dependencies.principal.accountId,
  });
};
