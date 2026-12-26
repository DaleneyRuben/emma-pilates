import {
  classCancelledNotice,
  waitlistPlaceNotice,
  type CancelledClassHolder,
} from './class-notices';

const at = (instant: string): Date => new Date(instant);

describe('Class notices to a Client', () => {
  const cancelled = (holder: CancelledClassHolder, belowMinimum = false) =>
    classCancelledNotice({
      accountId: 'client-account',
      sessionId: 'session-1',
      classTypeName: 'Reformer Pilates',
      // Wednesday 2 December, 18:30 in Bolivia.
      startsAt: at('2026-12-02T22:30:00.000Z'),
      occurredAt: at('2026-12-01T12:00:00.000Z'),
      holder,
      belowMinimum,
    });

  it('names the cancelled class in the title and opens the class', () => {
    expect(cancelled('plan')).toEqual({
      accountId: 'client-account',
      category: 'booking_schedule',
      type: 'session_cancelled',
      businessEventKey: 'session-cancelled:session-1',
      title: 'Clase cancelada: mié 2 dic, 18:30',
      message: 'Reformer Pilates. La clase volvió a tu plan.',
      destination: { type: 'session', id: 'session-1' },
      occurredAt: at('2026-12-01T12:00:00.000Z'),
    });
  });

  it.each([
    ['guest_pass', false, 'Tu clase de invitada sigue disponible.'],
    ['waitlist', false, 'Estabas en la lista de espera.'],
    ['plan', true, 'No llegó al mínimo. La clase volvió a tu plan.'],
    [
      'guest_pass',
      true,
      'No llegó al mínimo. Tu clase de invitada sigue disponible.',
    ],
    ['waitlist', true, 'Estabas en la lista de espera.'],
  ] as const)(
    'tells the %s holder what happens to the class (below the minimum: %s)',
    (holder, belowMinimum, sentence) => {
      expect(cancelled(holder, belowMinimum).message).toBe(
        `Reformer Pilates. ${sentence}`,
      );
    },
  );

  it('names the Bolivia day of a class that is already tomorrow in UTC', () => {
    expect(
      classCancelledNotice({
        accountId: 'client-account',
        sessionId: 'session-1',
        classTypeName: 'Mat Pilates',
        startsAt: at('2026-12-03T00:30:00.000Z'),
        occurredAt: at('2026-12-01T12:00:00.000Z'),
        holder: 'plan',
        belowMinimum: false,
      }).title,
    ).toBe('Clase cancelada: mié 2 dic, 20:30');
  });

  describe('for a place from the Waitlist', () => {
    // Tuesday 1 December, 11:00 in Bolivia.
    const startsAt = at('2026-12-01T15:00:00.000Z');
    const place = (
      now: Date,
      cancellationWindowMinutes = 150,
      holder: 'plan' | 'guest_pass' = 'plan',
    ) =>
      waitlistPlaceNotice({
        accountId: 'client-account',
        waitlistEntryId: 'entry-1',
        bookingId: 'booking-1',
        classTypeName: 'Mat Pilates',
        startsAt,
        now,
        occurredAt: now,
        cancellationWindowMinutes,
        holder,
      });

    it('names the class and until when the place can be cancelled', () => {
      const now = at('2026-11-30T12:00:00.000Z');
      expect(place(now)).toEqual({
        accountId: 'client-account',
        category: 'booking_schedule',
        type: 'waitlist_promoted',
        businessEventKey: 'waitlist-promoted:entry-1',
        title: 'Ya tienes lugar: mar 1 dic, 11:00',
        message:
          'Mat Pilates. Si no puedes, cancela hasta las 08:30 de ese día.',
        destination: { type: 'booking', id: 'booking-1' },
        occurredAt: now,
      });
    });

    it('says cancelling spends the class from the moment the deadline passes', () => {
      expect(place(at('2026-12-01T12:29:59.999Z')).message).toBe(
        'Mat Pilates. Si no puedes, cancela hasta las 08:30 de ese día.',
      );
      expect(place(at('2026-12-01T12:30:00.000Z')).message).toBe(
        'Mat Pilates. Si cancelas ahora, se descuenta la clase.',
      );
    });

    it('tells a guest that cancelling late loses her guest class', () => {
      const guest = (now: string) => place(at(now), 150, 'guest_pass').message;
      expect(guest('2026-12-01T12:29:59.999Z')).toBe(
        'Mat Pilates. Si no puedes, cancela hasta las 08:30 de ese día.',
      );
      expect(guest('2026-12-01T12:30:00.000Z')).toBe(
        'Mat Pilates. Si cancelas ahora, pierdes tu clase de invitada.',
      );
    });

    it('names the day of a deadline that falls the day before the class', () => {
      expect(place(at('2026-11-29T12:00:00.000Z'), 15 * 60).message).toBe(
        'Mat Pilates. Si no puedes, cancela hasta las 20:00 del lun 30 nov.',
      );
    });
  });
});
