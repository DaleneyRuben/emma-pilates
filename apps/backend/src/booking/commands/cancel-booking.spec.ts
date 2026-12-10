import { cancelBooking } from './cancel-booking';

describe('cancelBooking', () => {
  const now = new Date('2026-09-10T12:00:00Z');
  const booking = {
    id: 'booking-id',
    clientId: 'client-id',
    subscriptionId: 'subscription-id',
    state: 'booked' as const,
    session: {
      id: 'session-id',
      branchId: 'branch-id',
      startsAt: new Date('2026-09-10T16:00:01Z'),
      state: 'scheduled' as const,
    },
  };

  it('cancels an owned Booking strictly before the Cancellation Window', async () => {
    const cancel = jest.fn().mockResolvedValue(undefined);

    await expect(
      cancelBooking(
        { bookingId: booking.id },
        {
          principal: {
            accountId: 'account-id',
            authenticationSessionId: 'authentication-session-id',
            identity: { kind: 'client', clientId: booking.clientId },
          },
          loadBooking: jest.fn().mockResolvedValue(booking),
          cancel,
          cancellationWindowMinutes: () => Promise.resolve(150),
          now: () => now,
        },
      ),
    ).resolves.toBeUndefined();

    expect(cancel).toHaveBeenCalledWith({
      bookingId: booking.id,
      clientId: booking.clientId,
      subscriptionId: booking.subscriptionId,
      cancelledByAccountId: 'account-id',
      returnsClass: true,
    });
  });

  const clientPrincipal = {
    accountId: 'account-id',
    authenticationSessionId: 'authentication-session-id',
    identity: { kind: 'client' as const, clientId: booking.clientId },
  };
  const startingAt = (startsAt: string) => ({
    ...booking,
    session: { ...booking.session, startsAt: new Date(startsAt) },
  });

  it('cancels late at the Cancellation Window boundary and keeps the class spent', async () => {
    const cancel = jest.fn().mockResolvedValue(undefined);

    await cancelBooking(
      { bookingId: booking.id },
      {
        principal: clientPrincipal,
        loadBooking: jest
          .fn()
          .mockResolvedValue(startingAt('2026-09-10T14:30:00Z')),
        cancel,
        cancellationWindowMinutes: () => Promise.resolve(150),
        now: () => now,
      },
    );

    expect(cancel).toHaveBeenCalledWith(
      expect.objectContaining({ bookingId: booking.id, returnsClass: false }),
    );
  });

  it('rejects a Booking whose Session has already started', async () => {
    const cancel = jest.fn();

    await expect(
      cancelBooking(
        { bookingId: booking.id },
        {
          principal: clientPrincipal,
          loadBooking: jest
            .fn()
            .mockResolvedValue(startingAt('2026-09-10T12:00:00Z')),
          cancel,
          cancellationWindowMinutes: () => Promise.resolve(150),
          now: () => now,
        },
      ),
    ).rejects.toThrow('Session has already started');

    expect(cancel).not.toHaveBeenCalled();
  });

  // Booking ADR-0016 lets the Client cancel late; staff working on her behalf
  // keep the earlier refusal, so the admin web and the Staff app never deduct
  // a class while saying it returns.
  const administrator = {
    accountId: 'admin-account',
    authenticationSessionId: 'authentication-session-id',
    identity: {
      kind: 'staff' as const,
      staffMemberId: 'admin',
      role: 'administrator' as const,
      branchIds: [],
    },
  };

  it('refuses a staff cancellation inside the Cancellation Window', async () => {
    const cancel = jest.fn();

    await expect(
      cancelBooking(
        { bookingId: booking.id },
        {
          principal: administrator,
          loadBooking: jest
            .fn()
            .mockResolvedValue(startingAt('2026-09-10T14:30:00Z')),
          cancel,
          cancellationWindowMinutes: () => Promise.resolve(150),
          now: () => now,
        },
      ),
    ).rejects.toThrow('Booking is inside the Cancellation Window');

    expect(cancel).not.toHaveBeenCalled();
  });

  // Staff usability 3.2 (owner, 2026-12-05): staff do what the Client can.
  // A late cancellation spends the class, so a build that confirms it says
  // so; an older build, which still promises the class back, keeps the 409.
  it('lets staff cancel late, spending the class, once they confirm it', async () => {
    const cancel = jest.fn();

    await cancelBooking(
      { bookingId: booking.id, acceptsSpentClass: true },
      {
        principal: administrator,
        loadBooking: jest
          .fn()
          .mockResolvedValue(startingAt('2026-09-10T14:30:00Z')),
        cancel,
        cancellationWindowMinutes: () => Promise.resolve(150),
        now: () => now,
      },
    );

    expect(cancel).toHaveBeenCalledWith(
      expect.objectContaining({ returnsClass: false }),
    );
  });

  it('lets staff cancel before the Cancellation Window and return the class', async () => {
    const cancel = jest.fn().mockResolvedValue(undefined);

    await cancelBooking(
      { bookingId: booking.id },
      {
        principal: administrator,
        loadBooking: jest.fn().mockResolvedValue(booking),
        cancel,
        cancellationWindowMinutes: () => Promise.resolve(150),
        now: () => now,
      },
    );

    expect(cancel).toHaveBeenCalledWith(
      expect.objectContaining({ returnsClass: true }),
    );
  });
});
