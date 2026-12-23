import {
  isMinimumBookingsCheckDue,
  minimumNotMetTrainerNotice,
} from './session-start-checks';

const at = (instant: string): Date => new Date(instant);

// Tuesday 2026-09-22, 18:00 in Bolivia, for 50 minutes.
const session = {
  startsAt: at('2026-09-22T22:00:00.000Z'),
  endsAt: at('2026-09-22T22:50:00.000Z'),
};
// Checked 3 hours before, at 15:00 in Bolivia.
const checkedAt = at('2026-09-22T19:00:30.000Z');

describe('Session start checks', () => {
  it('keeps a missed Minimum Bookings check due after the Session starts, so a restarted worker settles it', () => {
    expect(isMinimumBookingsCheckDue(session, session.startsAt, 180)).toBe(
      true,
    );
    expect(
      isMinimumBookingsCheckDue(session, at('2026-09-23T13:00:00.000Z'), 180),
    ).toBe(true);
  });

  it('makes the Minimum Bookings check due from the configured lead time', () => {
    expect(
      isMinimumBookingsCheckDue(session, at('2026-09-22T18:59:59.999Z'), 180),
    ).toBe(false);
    expect(
      isMinimumBookingsCheckDue(session, at('2026-09-22T19:00:00.000Z'), 180),
    ).toBe(true);
    expect(
      isMinimumBookingsCheckDue(session, at('2026-09-22T21:59:59.999Z'), 180),
    ).toBe(true);
    expect(
      isMinimumBookingsCheckDue(session, at('2026-09-22T19:30:00.000Z'), 120),
    ).toBe(false);
  });

  it('tells the Trainer which class was cancelled for not reaching the minimum and opens their agenda', () => {
    expect(
      minimumNotMetTrainerNotice({
        accountId: 'trainer-account',
        sessionId: 'session-1',
        classTypeName: 'Mat Pilates',
        startsAt: session.startsAt,
        minimumBookings: 2,
        bookedCount: 1,
        occurredAt: checkedAt,
      }),
    ).toEqual({
      accountId: 'trainer-account',
      category: 'booking_schedule',
      type: 'session_cancelled',
      businessEventKey: 'session-cancelled:session-1',
      title: 'Clase cancelada',
      message:
        'Se canceló Mat Pilates del mar 22 sep, 18:00: no llegó al mínimo de reservas.',
      destination: { type: 'trainer_schedule', id: null },
      occurredAt: checkedAt,
    });
  });

  it('names the Bolivia day when the class is not today', () => {
    expect(
      minimumNotMetTrainerNotice({
        accountId: 'trainer-account',
        sessionId: 'session-1',
        classTypeName: 'Reformer',
        // Wednesday 07:00 in Bolivia, checked on Tuesday evening.
        startsAt: at('2026-09-23T11:00:00.000Z'),
        minimumBookings: 3,
        bookedCount: 2,
        occurredAt: at('2026-09-23T03:30:00.000Z'),
      }).message,
    ).toBe(
      'Se canceló Reformer del mié 23 sep, 07:00: no llegó al mínimo de reservas.',
    );
  });

  // BG-3 (board E-F06): a class nobody booked says so.
  it('says nobody booked it when it had no reservations', () => {
    expect(
      minimumNotMetTrainerNotice({
        accountId: 'trainer-account',
        sessionId: 'session-1',
        classTypeName: 'Reformer',
        startsAt: at('2026-09-23T11:00:00.000Z'),
        minimumBookings: 1,
        bookedCount: 0,
        occurredAt: at('2026-09-23T03:30:00.000Z'),
      }).message,
    ).toBe('Se canceló Reformer del mié 23 sep, 07:00: no tuvo reservas.');
  });
});
