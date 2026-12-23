import { type FindHeldSubscription } from './held-subscription';
import type { BookableSubscription } from './create-booking';
import { decideGuestPassBooking } from '../payments/guest-pass';

type WaitlistSession = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  state: 'scheduled' | 'cancelled';
};

type ActiveWaitlistEntry = {
  id: string;
  clientId: string;
  joinedByAccountId: string;
};

type PromoteWaitlistDependencies = {
  loadSession(sessionId: string): Promise<WaitlistSession | null>;
  countLiveBookings(sessionId: string): Promise<number>;
  loadActiveEntries(sessionId: string): Promise<ActiveWaitlistEntry[]>;
  findEligibleSubscription(input: {
    clientId: string;
    onDate: Date;
  }): Promise<(BookableSubscription & { spendsGuestPass?: boolean }) | null>;
  findApprovedFreeze?(input: {
    clientId: string;
    onDate: Date;
  }): Promise<{ endsOn: Date } | null>;
  findHeldSubscription?: FindHeldSubscription;
  hasOverlappingBooking(input: {
    clientId: string;
    startsAt: Date;
    endsAt: Date;
  }): Promise<boolean>;
  createBooking(input: {
    sessionId: string;
    clientId: string;
    subscriptionId: string;
    createdByAccountId: string;
  }): Promise<{ id: string }>;
  closeAsPromoted(input: { entryId: string; bookingId: string }): Promise<void>;
  now(): Date;
};

export const promoteWaitlist = async (
  command: { sessionId: string },
  dependencies: PromoteWaitlistDependencies,
): Promise<{ entryId: string; bookingId: string }[]> => {
  const session = await dependencies.loadSession(command.sessionId);

  if (
    session === null ||
    session.state !== 'scheduled' ||
    // ADR-0016: a freed spot goes to the Waitlist until the Session starts.
    session.startsAt.getTime() <= dependencies.now().getTime()
  ) {
    return [];
  }

  let remainingCapacity =
    session.capacity - (await dependencies.countLiveBookings(session.id));
  const promotions: { entryId: string; bookingId: string }[] = [];

  if (remainingCapacity <= 0) {
    return promotions;
  }

  const entries = await dependencies.loadActiveEntries(session.id);

  for (const entry of entries) {
    if (remainingCapacity === 0) {
      break;
    }

    const subscription = await dependencies.findEligibleSubscription({
      clientId: entry.clientId,
      onDate: session.startsAt,
    });

    if (subscription === null) {
      continue;
    }

    // The last place stays for a Client with a Plan, here as when she books
    // it herself (owner, 2026-12-23). The guest keeps her position.
    if (
      subscription.spendsGuestPass === true &&
      decideGuestPassBooking({
        placesLeft: remainingCapacity,
        guestPassesAlreadyUsed: 0,
      }) !== null
    ) {
      continue;
    }

    const freeze = dependencies.findApprovedFreeze
      ? await dependencies.findApprovedFreeze({
          clientId: entry.clientId,
          onDate: session.startsAt,
        })
      : null;
    if (freeze !== null) {
      continue;
    }

    const held = dependencies.findHeldSubscription
      ? await dependencies.findHeldSubscription({
          clientId: entry.clientId,
          onDate: session.startsAt,
        })
      : null;
    if (held !== null) {
      continue;
    }

    if (
      await dependencies.hasOverlappingBooking({
        clientId: entry.clientId,
        startsAt: session.startsAt,
        endsAt: session.endsAt,
      })
    ) {
      continue;
    }

    // Funding can still fail after the eligibility read, for instance when
    // the extra class was spent between the two. Skip that entry so the
    // next Client, and every other operation on the Session, proceeds.
    let booking: { id: string };
    try {
      booking = await dependencies.createBooking({
        sessionId: session.id,
        clientId: entry.clientId,
        subscriptionId: subscription.id,
        createdByAccountId: entry.joinedByAccountId,
      });
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === 'No eligible Subscription'
      ) {
        continue;
      }
      throw error;
    }
    await dependencies.closeAsPromoted({
      entryId: entry.id,
      bookingId: booking.id,
    });
    promotions.push({ entryId: entry.id, bookingId: booking.id });
    remainingCapacity -= 1;
  }

  return promotions;
};
