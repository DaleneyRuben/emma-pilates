import { classReminderNotice, dueClassReminder } from './class-reminders';

const at = (instant: string): Date => new Date(instant);

// Tuesday 2026-09-22, 18:00 in Bolivia.
const startsAt = at('2026-09-22T22:00:00.000Z');
const booking = {
  bookingId: 'booking-1',
  accountId: 'account-1',
  classTypeName: 'Mat Pilates',
  startsAt,
  createdAt: at('2026-09-20T15:00:00.000Z'),
  isFirstClass: false,
  minimumChecked: true,
  holder: 'plan' as const,
  cancellationWindowMinutes: 150,
};

// The minimum check looks at a class 3 hours before it.
const due = (
  facts: Partial<typeof booking>,
  instant: string,
  checkLeadMinutes = 180,
) => dueClassReminder({ ...booking, ...facts }, at(instant), checkLeadMinutes);

describe('due class reminders', () => {
  it('sends the day reminder from 24 hours before until the second one takes over', () => {
    expect(due({}, '2026-09-21T21:59:59.999Z')).toBeNull();
    expect(due({}, '2026-09-21T22:00:00.000Z')).toBe('day');
    expect(due({}, '2026-09-22T18:59:59.999Z')).toBe('day');
  });

  it('sends the second one from 3 hours before until the Session starts', () => {
    expect(due({}, '2026-09-22T19:00:00.000Z')).toBe('hour');
    expect(due({}, '2026-09-22T21:59:59.999Z')).toBe('hour');
    expect(due({}, '2026-09-22T22:00:00.000Z')).toBeNull();
  });

  it('waits for the minimum check, as the class may still be cancelled', () => {
    const unchecked = { minimumChecked: false };
    expect(due(unchecked, '2026-09-22T18:00:00.000Z')).toBe('day');
    expect(due(unchecked, '2026-09-22T19:00:00.000Z')).toBeNull();
    // A check the studio moved to 1 hour before is not awaited until then.
    expect(due(unchecked, '2026-09-22T19:00:00.000Z', 60)).toBe('hour');
    expect(due(unchecked, '2026-09-22T21:00:00.000Z', 60)).toBeNull();
  });

  it('skips the day reminder when the Booking was made inside its window', () => {
    const late = { createdAt: at('2026-09-22T10:00:00.000Z') };
    expect(due(late, '2026-09-22T12:00:00.000Z')).toBeNull();
    expect(due(late, '2026-09-22T19:00:00.000Z')).toBe('hour');
  });

  it('sends nothing to whoever booked once the second one was due', () => {
    expect(
      due(
        { createdAt: at('2026-09-22T18:59:59.999Z') },
        '2026-09-22T19:00:00.000Z',
      ),
    ).toBe('hour');
    expect(
      due(
        { createdAt: at('2026-09-22T19:00:00.000Z') },
        '2026-09-22T19:01:00.000Z',
      ),
    ).toBeNull();
  });
});

// Wednesday 23, 07:00 in Bolivia: three hours before is the small hours.
const early = {
  startsAt: at('2026-09-23T11:00:00.000Z'),
  minimumChecked: false,
};

describe('the second reminder of a class before 10:00', () => {
  it('goes out at 20:00 of the evening before', () => {
    expect(due(early, '2026-09-22T23:59:59.999Z')).toBe('day');
    expect(due(early, '2026-09-23T00:00:00.000Z')).toBe('hour');
  });

  it('is not sent once that evening is over, nor at dawn', () => {
    // 23:59 and midnight in Bolivia, then 04:00.
    expect(due(early, '2026-09-23T03:59:59.999Z')).toBe('hour');
    expect(due(early, '2026-09-23T04:00:00.000Z')).toBeNull();
    expect(
      due({ ...early, minimumChecked: true }, '2026-09-23T08:00:00.000Z'),
    ).toBeNull();
  });

  it('is not sent to whoever booked from 20:00 on', () => {
    expect(
      due(
        { ...early, createdAt: at('2026-09-23T00:00:00.000Z') },
        '2026-09-23T00:01:00.000Z',
      ),
    ).toBeNull();
  });

  it('covers 09:59, and leaves 10:00 to the three hours', () => {
    const at959 = { startsAt: at('2026-09-23T13:59:00.000Z') };
    const at10 = { startsAt: at('2026-09-23T14:00:00.000Z') };
    expect(due(at959, '2026-09-23T00:00:00.000Z')).toBe('hour');
    expect(due(at10, '2026-09-23T00:00:00.000Z')).toBe('day');
    expect(due(at10, '2026-09-23T10:59:59.999Z')).toBe('day');
    expect(due(at10, '2026-09-23T11:00:00.000Z')).toBe('hour');
  });

  it('covers a class at midnight, by the Bolivia day', () => {
    const midnight = {
      startsAt: at('2026-09-23T04:00:00.000Z'),
      minimumChecked: true,
    };
    expect(due(midnight, '2026-09-22T23:59:59.999Z')).toBe('day');
    expect(due(midnight, '2026-09-23T00:00:00.000Z')).toBe('hour');
  });
});

describe('class reminder copy', () => {
  it('names the class and the Bolivia time for tomorrow', () => {
    expect(
      classReminderNotice({
        ...booking,
        kind: 'day',
        occurredAt: at('2026-09-21T22:00:00.000Z'),
      }),
    ).toEqual({
      accountId: 'account-1',
      category: 'reminder',
      type: 'class_reminder_day',
      businessEventKey: 'class-reminder-day:booking-1',
      title: 'Recordatorio',
      message: 'Mañana tienes Mat Pilates a las 18:00.',
      destination: { type: 'booking', id: 'booking-1' },
      occurredAt: at('2026-09-21T22:00:00.000Z'),
    });
  });

  it('tells her what to bring the day before her first class', () => {
    expect(
      classReminderNotice({
        ...booking,
        isFirstClass: true,
        kind: 'day',
        occurredAt: at('2026-09-21T22:00:00.000Z'),
      }),
    ).toMatchObject({
      type: 'class_reminder_day',
      businessEventKey: 'class-reminder-day:booking-1',
      title: 'Mañana es tu primera clase: 18:00',
      message: 'Trae medias antideslizantes y llega 5 a 10 minutos antes.',
      destination: { type: 'booking', id: 'booking-1' },
    });
  });

  it('keeps the usual words for her first class once the day has come', () => {
    expect(
      classReminderNotice({
        ...booking,
        isFirstClass: true,
        kind: 'day',
        occurredAt: at('2026-09-22T12:00:00.000Z'),
      }),
    ).toMatchObject({
      title: 'Recordatorio',
      message: 'Hoy tienes Mat Pilates a las 18:00.',
    });
  });
});

// Idea 3 (owner, 2026-12-23): in time to cancel, and until when.
describe('the copy of the second reminder', () => {
  const second = (
    facts: Partial<Parameters<typeof classReminderNotice>[0]>,
    occurredAt: string,
  ) => {
    const { title, message } = classReminderNotice({
      ...booking,
      ...facts,
      kind: 'hour',
      occurredAt: at(occurredAt),
    });
    return [title, message];
  };

  it('names the class today and the limit of the studio', () => {
    expect(second({}, '2026-09-22T19:00:00.000Z')).toEqual([
      'Hoy: Mat Pilates a las 18:00',
      'Puedes cancelar sin perder la clase hasta las 15:30.',
    ]);
    expect(
      second({ cancellationWindowMinutes: 120 }, '2026-09-22T19:00:00.000Z')[1],
    ).toBe('Puedes cancelar sin perder la clase hasta las 16:00.');
  });

  it('names the class tomorrow the evening before', () => {
    expect(second(early, '2026-09-23T00:00:00.000Z')).toEqual([
      'Mañana: Mat Pilates a las 07:00',
      'Puedes cancelar sin perder la clase hasta las 04:30.',
    ]);
  });

  it('speaks to a guest of her guest class', () => {
    expect(
      second({ holder: 'guest_pass' }, '2026-09-22T19:00:00.000Z')[1],
    ).toBe('Puedes cancelar sin perder tu clase de invitada hasta las 15:30.');
  });

  it('says what cancelling costs once the limit has come', () => {
    expect(second({}, '2026-09-22T19:29:59.999Z')[1]).toBe(
      'Puedes cancelar sin perder la clase hasta las 15:30.',
    );
    expect(second({}, '2026-09-22T19:30:00.000Z')).toEqual([
      'Hoy: Mat Pilates a las 18:00',
      'Si cancelas ahora, se descuenta la clase.',
    ]);
    expect(
      second({ holder: 'guest_pass' }, '2026-09-22T20:00:00.000Z')[1],
    ).toBe('Si cancelas ahora, pierdes tu clase de invitada.');
  });

  it('keeps its type, its key and the Booking it opens', () => {
    expect(
      classReminderNotice({
        ...booking,
        isFirstClass: true,
        kind: 'hour',
        occurredAt: at('2026-09-22T19:00:00.000Z'),
      }),
    ).toMatchObject({
      category: 'reminder',
      type: 'class_reminder_hour',
      businessEventKey: 'class-reminder-hour:booking-1',
      title: 'Hoy: Mat Pilates a las 18:00',
      destination: { type: 'booking', id: 'booking-1' },
    });
  });
});
