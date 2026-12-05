import { createBooking } from './create-booking';
import { subscriptionHeldMessage } from './held-subscription';
import { joinWaitlist } from './join-waitlist';
import { promoteWaitlist } from './promote-waitlist';
import { rescheduleBooking } from './reschedule-booking';

// Booking ADR-0015: while an Observation holds her Subscription, the Client
// keeps her Bookings but cannot book, join a Waitlist, reschedule, or be
// promoted from one.
const principal = {
  accountId: 'account-id',
  authenticationSessionId: 'authentication-session-id',
  identity: { kind: 'client' as const, clientId: 'client-id' },
};
const held = () => jest.fn().mockResolvedValue({ id: 'subscription-id' });
const session = {
  id: 'session-id',
  branchId: 'branch-id',
  startsAt: new Date('2026-12-08T15:00:00.000Z'),
  endsAt: new Date('2026-12-08T16:00:00.000Z'),
  capacity: 8,
  state: 'scheduled' as const,
};
const now = () => new Date('2026-12-04T15:00:00.000Z');

describe('a held Subscription', () => {
  it('refuses a new Booking', async () => {
    const create = jest.fn();
    const findHeldSubscription = held();
    await expect(
      createBooking(
        { sessionId: session.id },
        {
          principal,
          loadSession: jest.fn().mockResolvedValue(session),
          countLiveBookings: jest.fn().mockResolvedValue(0),
          findEligibleSubscription: jest
            .fn()
            .mockResolvedValue({ id: 'subscription-id' }),
          findHeldSubscription,
          hasOverlappingBooking: jest.fn().mockResolvedValue(false),
          create,
          now,
        },
      ),
    ).rejects.toThrow(subscriptionHeldMessage);
    expect(findHeldSubscription).toHaveBeenCalledWith({
      clientId: 'client-id',
      onDate: session.startsAt,
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('refuses a Waitlist join', async () => {
    const create = jest.fn();
    await expect(
      joinWaitlist(
        { sessionId: session.id },
        {
          principal,
          loadSession: jest.fn().mockResolvedValue({ ...session, capacity: 1 }),
          countLiveBookings: jest.fn().mockResolvedValue(1),
          findEligibleSubscription: jest
            .fn()
            .mockResolvedValue({ id: 'subscription-id' }),
          findHeldSubscription: held(),
          hasLiveBooking: jest.fn().mockResolvedValue(false),
          hasActiveEntry: jest.fn().mockResolvedValue(false),
          create,
          cancellationWindowMinutes: () => Promise.resolve(150),
          now,
        },
      ),
    ).rejects.toThrow(subscriptionHeldMessage);
    expect(create).not.toHaveBeenCalled();
  });

  it('refuses a Reschedule', async () => {
    const reschedule = jest.fn();
    await expect(
      rescheduleBooking(
        { bookingId: 'booking-id', targetSessionId: 'target-session-id' },
        {
          principal,
          loadBooking: jest.fn().mockResolvedValue({
            id: 'booking-id',
            clientId: 'client-id',
            subscriptionId: 'subscription-id',
            state: 'booked',
            session: {
              id: 'source-session-id',
              branchId: 'branch-id',
              startsAt: new Date('2026-12-08T13:30:00.000Z'),
              state: 'scheduled',
            },
          }),
          loadSession: jest
            .fn()
            .mockResolvedValue({ ...session, id: 'target-session-id' }),
          countLiveBookings: jest.fn().mockResolvedValue(0),
          findHeldSubscription: held(),
          hasOverlappingBooking: jest.fn().mockResolvedValue(false),
          reschedule,
          cancellationWindowMinutes: () => Promise.resolve(150),
          // A reschedule is the late move, inside the Cancellation Window.
          now: () => new Date('2026-12-08T12:00:00.000Z'),
        },
      ),
    ).rejects.toThrow(subscriptionHeldMessage);
    expect(reschedule).not.toHaveBeenCalled();
  });

  it('is skipped by a Waitlist promotion', async () => {
    const createBooking = jest.fn().mockResolvedValue({ id: 'booking-id' });
    await expect(
      promoteWaitlist(
        { sessionId: session.id },
        {
          loadSession: jest.fn().mockResolvedValue({ ...session, capacity: 1 }),
          countLiveBookings: jest.fn().mockResolvedValue(0),
          loadActiveEntries: jest.fn().mockResolvedValue([
            {
              id: 'held-entry',
              clientId: 'client-id',
              joinedByAccountId: 'account-id',
            },
          ]),
          findEligibleSubscription: jest
            .fn()
            .mockResolvedValue({ id: 'subscription-id' }),
          findHeldSubscription: held(),
          hasOverlappingBooking: jest.fn().mockResolvedValue(false),
          createBooking,
          closeAsPromoted: jest.fn(),
          cancellationWindowMinutes: () => Promise.resolve(150),
          now,
        },
      ),
    ).resolves.toEqual([]);
    expect(createBooking).not.toHaveBeenCalled();
  });
});
