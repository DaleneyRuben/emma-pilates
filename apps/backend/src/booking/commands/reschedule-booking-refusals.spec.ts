import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { rescheduleBooking } from './reschedule-booking';

// OBS19: a Booking cancelled meanwhile, or an ineligible target, is a 409
// with its own code; only a Client or Branch she cannot act for stays a 403.
const owner: AuthenticatedPrincipal = {
  accountId: 'account-id',
  authenticationSessionId: 'authentication-session-id',
  identity: { kind: 'client', clientId: 'client-id' },
};
const assistantAt = (branchIds: string[]): AuthenticatedPrincipal => ({
  accountId: 'assistant-account-id',
  authenticationSessionId: 'authentication-session-id',
  identity: {
    kind: 'staff',
    staffMemberId: 'assistant-id',
    role: 'assistant',
    branchIds,
  },
});
const source = {
  id: 'source-session-id',
  branchId: 'branch-id',
  startsAt: new Date('2026-09-10T13:30:00Z'),
  state: 'scheduled' as const,
};
const target = {
  id: 'target-session-id',
  branchId: 'branch-id',
  startsAt: new Date('2026-09-10T15:00:00Z'),
  endsAt: new Date('2026-09-10T16:00:00Z'),
  capacity: 8,
  state: 'scheduled' as const,
};
const booking = {
  id: 'booking-id',
  clientId: 'client-id',
  subscriptionId: 'subscription-id',
  state: 'booked' as const,
  session: source,
};

const attempt = (overrides: {
  principal?: AuthenticatedPrincipal;
  booking?: object | null;
  target?: object | null;
  now?: Date;
}) =>
  rescheduleBooking(
    { bookingId: 'booking-id', targetSessionId: 'target-session-id' },
    {
      principal: overrides.principal ?? owner,
      loadBooking: jest
        .fn()
        .mockResolvedValue(
          overrides.booking === undefined ? booking : overrides.booking,
        ),
      loadSession: jest
        .fn()
        .mockResolvedValue(
          overrides.target === undefined ? target : overrides.target,
        ),
      countLiveBookings: jest.fn().mockResolvedValue(0),
      hasOverlappingBooking: jest.fn().mockResolvedValue(false),
      reschedule: jest.fn().mockResolvedValue({ id: 'replacement-id' }),
      cancellationWindowMinutes: () => Promise.resolve(60),
      now: () => overrides.now ?? new Date('2026-09-10T12:00:00Z'),
    },
  );

describe('rescheduleBooking refusals', () => {
  it('says a Booking cancelled meanwhile is not reschedulable', async () => {
    await expect(
      attempt({ booking: { ...booking, state: 'cancelled' } }),
    ).rejects.toThrow('Booking is not reschedulable');
  });

  it('says a Booking whose Session was cancelled is not reschedulable', async () => {
    await expect(
      attempt({
        booking: { ...booking, session: { ...source, state: 'cancelled' } },
      }),
    ).rejects.toThrow('Booking is not reschedulable');
  });

  it('says the same to an Assistant at its Branch', async () => {
    await expect(
      attempt({
        principal: assistantAt(['branch-id']),
        booking: { ...booking, state: 'cancelled' },
      }),
    ).rejects.toThrow('Booking is not reschedulable');
  });

  it('refuses a Booking whose Session already started by its window', async () => {
    await expect(
      attempt({ now: new Date('2026-09-10T14:00:00Z') }),
    ).rejects.toThrow('Booking is outside the Cancellation Window');
  });

  it('calls a cancelled target Session ineligible', async () => {
    await expect(
      attempt({ target: { ...target, state: 'cancelled' } }),
    ).rejects.toThrow('Target Session is not eligible for Reschedule');
  });

  it('calls a missing target Session ineligible', async () => {
    await expect(attempt({ target: null })).rejects.toThrow(
      'Target Session is not eligible for Reschedule',
    );
  });

  it('still denies a missing Booking', async () => {
    await expect(attempt({ booking: null })).rejects.toThrow(
      'Booking access is denied',
    );
  });

  it('denies another Client before telling her the Booking state', async () => {
    await expect(
      attempt({
        booking: { ...booking, clientId: 'other-client', state: 'cancelled' },
      }),
    ).rejects.toThrow('Booking access is denied');
  });

  it('denies an Assistant outside the Booking Branch before its state', async () => {
    await expect(
      attempt({
        principal: assistantAt(['other-branch']),
        booking: { ...booking, state: 'cancelled' },
      }),
    ).rejects.toThrow('Booking access is denied');
  });

  it('denies an Assistant outside the target Branch', async () => {
    await expect(
      attempt({
        principal: assistantAt(['branch-id']),
        target: { ...target, branchId: 'other-branch' },
      }),
    ).rejects.toThrow('Booking access is denied');
  });
});
