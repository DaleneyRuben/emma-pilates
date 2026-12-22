import {
  planHealthPause,
  type HealthPauseFacts,
  type HealthPausePlan,
} from './plan-health-pause';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
// 09:00 in La Paz.
const at = (value: string) => new Date(`${value}T13:00:00.000Z`);

const plan = (overrides: Partial<HealthPausePlan> = {}): HealthPausePlan => ({
  id: 'plan',
  kind: 'paid',
  startsOn: day('2026-11-11'),
  endsOn: day('2027-02-08'),
  held: false,
  classesLeft: 5,
  ...overrides,
});

const facts = (
  overrides: Partial<HealthPauseFacts> = {},
): HealthPauseFacts => ({
  now: at('2026-12-22'),
  plans: [plan()],
  classes: [],
  sales: [],
  freezes: [],
  otherPauses: [],
  ...overrides,
});

const from = (startsOn: string, endsOn: string) => ({
  startsOn: day(startsOn),
  endsOn: day(endsOn),
});

const allowed = (
  input: HealthPauseFacts,
  dates: { startsOn: Date; endsOn: Date },
  current?: { startsOn: Date; endsOn: Date },
) => {
  const result = planHealthPause(input, dates, current);
  if (!result.allowed) throw new Error(result.code);
  return result;
};

const booked = (
  bookingId: string,
  date: string,
  attendance: 'attended' | 'no_show' | null = null,
  subscriptionId = 'plan',
) => ({
  bookingId,
  subscriptionId,
  startsAt: at(date),
  state: 'booked' as const,
  attendance,
});

describe('health pause dates', () => {
  it('extends the plan by exactly the paused days, both ends included', () => {
    const result = allowed(facts(), from('2026-12-22', '2027-02-06'));

    expect(result).toMatchObject({
      subscriptionId: 'plan',
      days: 47,
      planEndsOnBefore: day('2027-02-08'),
      planEndsOn: day('2027-03-27'),
      canBookFrom: day('2027-02-07'),
    });
  });

  // Case 5: 40 days bring back an expired plan with the 13 it had.
  it('brings back a plan that expired after she stopped coming', () => {
    const result = allowed(
      facts({
        plans: [
          plan({ startsOn: day('2026-11-11'), endsOn: day('2026-12-10') }),
        ],
      }),
      from('2026-11-28', '2027-01-06'),
    );

    expect(result.days).toBe(40);
    expect(result.planEndsOn).toEqual(day('2027-01-19'));
  });

  it('may start later, up to the last day of the plan', () => {
    const later = facts({ plans: [plan({ endsOn: day('2027-01-10') })] });

    expect(allowed(later, from('2027-01-10', '2027-01-20')).planEndsOn).toEqual(
      day('2027-01-21'),
    );
    expect(
      planHealthPause(later, from('2027-01-11', '2027-01-20')),
    ).toMatchObject({ allowed: false, code: 'health_pause_no_plan' });
  });

  it('may already be over, up to yesterday', () => {
    expect(
      allowed(facts(), from('2026-12-01', '2026-12-21')).canBookFrom,
    ).toEqual(day('2026-12-22'));
    expect(
      planHealthPause(facts(), from('2026-12-01', '2026-12-20')),
    ).toMatchObject({ allowed: false, code: 'health_pause_ends_in_past' });
  });

  it('refuses an end before the start', () => {
    expect(
      planHealthPause(facts(), from('2026-12-24', '2026-12-23')),
    ).toMatchObject({ allowed: false, code: 'health_pause_dates_invalid' });
  });

  it('reads today in La Paz, not in UTC', () => {
    // 21:00 on 22 Dec in La Paz is already 23 Dec in UTC.
    const evening = facts({ now: new Date('2026-12-23T01:00:00.000Z') });

    expect(
      planHealthPause(evening, from('2026-12-01', '2026-12-21')).allowed,
    ).toBe(true);
  });

  it('never starts on or before a class she attended', () => {
    const attended = facts({
      classes: [booked('came', '2026-12-01', 'attended')],
    });

    expect(
      planHealthPause(attended, from('2026-12-01', '2027-01-06')),
    ).toMatchObject({ allowed: false, code: 'health_pause_attended' });
    expect(
      planHealthPause(attended, from('2026-12-02', '2027-01-06')).allowed,
    ).toBe(true);
  });

  it('does not cross another health pause', () => {
    const other = facts({ otherPauses: [from('2027-01-10', '2027-01-20')] });

    expect(
      planHealthPause(other, from('2026-12-22', '2027-01-10')),
    ).toMatchObject({ allowed: false, code: 'health_pause_overlaps' });
    expect(
      planHealthPause(other, from('2026-12-22', '2027-01-09')).allowed,
    ).toBe(true);
  });

  it('only pauses a paid plan', () => {
    for (const kind of ['courtesy', 'guest_pass'] as const) {
      expect(
        planHealthPause(
          facts({ plans: [plan({ kind })] }),
          from('2026-12-22', '2027-01-06'),
        ),
      ).toMatchObject({ allowed: false, code: 'health_pause_no_plan' });
    }
  });
});

describe('health pause classes', () => {
  it('cancels what is booked inside and returns what she missed', () => {
    const result = allowed(
      facts({
        classes: [
          booked('before', '2026-11-20', 'no_show'),
          booked('missed', '2026-11-30', 'no_show'),
          booked('unmarked', '2026-12-03'),
          { ...booked('late', '2026-12-05'), state: 'cancelled_late' },
          booked('inside', '2026-12-23'),
          booked('after', '2027-01-07'),
        ],
      }),
      from('2026-11-28', '2027-01-06'),
    );

    expect(result.returned).toEqual([
      { bookingId: 'missed', subscriptionId: 'plan', cause: 'missed' },
      { bookingId: 'unmarked', subscriptionId: 'plan', cause: 'missed' },
      { bookingId: 'late', subscriptionId: 'plan', cause: 'late_cancellation' },
      { bookingId: 'inside', subscriptionId: 'plan', cause: 'cancelled' },
    ]);
  });

  it('puts an evening class on its La Paz day', () => {
    const evening = {
      ...booked('evening', '2026-12-28'),
      startsAt: new Date('2026-12-29T00:00:00.000Z'),
    };
    const input = facts({ classes: [evening] });

    expect(
      allowed(input, from('2026-12-22', '2026-12-28')).returned,
    ).toHaveLength(1);
    expect(
      allowed(input, from('2026-12-29', '2026-12-30')).returned,
    ).toHaveLength(0);
  });

  // Case 9.
  it('needs a class left once the missed ones come back', () => {
    const spent = [plan({ classesLeft: 0 })];
    const dates = from('2026-11-28', '2027-01-06');

    expect(planHealthPause(facts({ plans: spent }), dates)).toMatchObject({
      allowed: false,
      code: 'health_pause_no_classes_left',
    });
    expect(
      planHealthPause(
        facts({
          plans: spent,
          classes: [booked('missed', '2026-12-01', 'no_show')],
        }),
        dates,
      ).allowed,
    ).toBe(true);
    expect(
      planHealthPause(
        facts({ plans: spent, classes: [booked('after', '2027-01-07')] }),
        dates,
      ).allowed,
    ).toBe(true);
  });

  it('refuses a correction that counts again a class she already spent', () => {
    // Without the pause's return she would be one class short.
    const spent = facts({
      plans: [plan({ classesLeft: -1 })],
      classes: [booked('missed', '2026-12-01', 'no_show')],
    });
    const current = from('2026-11-28', '2027-01-06');

    expect(
      planHealthPause(spent, from('2026-12-05', '2027-01-06'), current),
    ).toMatchObject({
      allowed: false,
      code: 'health_pause_class_already_used',
    });
    expect(
      planHealthPause(spent, from('2026-11-28', '2027-01-10'), current).allowed,
    ).toBe(true);
  });

  it('changes nothing when a returned class is marked attended later', () => {
    const marked = facts({
      classes: [
        {
          ...booked('marked', '2026-12-01', 'attended'),
          returnedByPause: true,
        },
      ],
    });
    const current = from('2026-11-28', '2027-01-06');

    expect(
      allowed(marked, from('2026-11-28', '2027-01-10'), current).returned,
    ).toHaveLength(1);
    // Starting after it counts it again.
    expect(
      allowed(marked, from('2026-12-02', '2027-01-06'), current).returned,
    ).toEqual([]);
  });

  it('cancels a booking the shorter plan no longer covers', () => {
    const result = allowed(
      facts({
        plans: [plan({ endsOn: day('2026-12-24') })],
        classes: [booked('beyond', '2026-12-30')],
      }),
      from('2026-12-20', '2026-12-22'),
      from('2026-12-20', '2027-01-20'),
    );

    expect(result.planEndsOn).toEqual(day('2026-12-27'));
    expect(result.returned).toEqual([
      { bookingId: 'beyond', subscriptionId: 'plan', cause: 'cancelled' },
    ]);
  });
});

describe('health pause and the next plan', () => {
  const old = plan({
    id: 'old',
    startsOn: day('2026-11-11'),
    endsOn: day('2026-12-10'),
  });
  const next = plan({
    id: 'next',
    startsOn: day('2026-12-11'),
    endsOn: day('2027-01-09'),
  });

  // Case 6.
  it('moves a next plan she has not used by the same days', () => {
    const result = allowed(
      facts({ plans: [next, old] }),
      from('2026-11-28', '2027-01-06'),
    );

    expect(result.subscriptionId).toBe('old');
    expect(result.movedPlans).toEqual([
      { id: 'next', startsOn: day('2027-01-20'), endsOn: day('2027-02-18') },
    ]);
  });

  it('puts the pause on the new plan once she attended a class of it', () => {
    const input = facts({
      plans: [old, next],
      classes: [booked('came', '2026-12-12', 'attended', 'next')],
    });

    expect(
      planHealthPause(input, from('2026-11-28', '2027-01-06')),
    ).toMatchObject({ allowed: false, code: 'health_pause_attended' });
    const result = allowed(input, from('2026-12-13', '2027-01-06'));
    expect(result.subscriptionId).toBe('next');
    expect(result.movedPlans).toEqual([]);
  });

  // Case 7.
  it('moves a sale still under review by the same days', () => {
    const result = allowed(
      facts({
        plans: [plan({ endsOn: day('2027-02-24') })],
        sales: [{ id: 'sale', kind: 'payment', startsOn: day('2027-02-25') }],
      }),
      from('2026-12-22', '2027-01-10'),
    );

    expect(result.movedSales).toEqual([
      { id: 'sale', kind: 'payment', startsOn: day('2027-03-17') },
    ]);
  });

  it('keeps a moved sale after the plan and inside the next plan window', () => {
    const overlapping = allowed(
      facts({
        plans: [plan({ endsOn: day('2027-01-05') })],
        sales: [{ id: 'sale', kind: 'payment', startsOn: day('2026-12-23') }],
      }),
      from('2026-12-22', '2026-12-31'),
    );
    expect(overlapping.movedSales[0]?.startsOn).toEqual(day('2027-01-16'));

    const far = allowed(
      facts({
        plans: [old],
        sales: [{ id: 'sale', kind: 'payment', startsOn: day('2027-01-20') }],
      }),
      from('2026-11-28', '2027-01-06'),
    );
    // 19 Jan plus 28 days.
    expect(far.movedSales[0]?.startsOn).toEqual(day('2027-02-16'));
  });

  // Case 8.
  it('cancels a booking on a day the moved plan no longer covers', () => {
    const result = allowed(
      facts({
        plans: [
          plan({ endsOn: day('2026-12-25') }),
          { ...next, startsOn: day('2026-12-26'), endsOn: day('2027-01-24') },
        ],
        classes: [booked('early', '2026-12-27', null, 'next')],
      }),
      from('2026-12-22', '2026-12-26'),
    );

    expect(result.returned).toEqual([
      { bookingId: 'early', subscriptionId: 'next', cause: 'cancelled' },
    ]);
  });
});

describe('health pause and a payment under observation', () => {
  const held = facts({ plans: [plan({ held: true })] });
  const current = from('2026-12-15', '2027-01-10');

  it('waits for the payment, and later only gets shorter', () => {
    expect(
      planHealthPause(held, from('2026-12-22', '2027-01-06')),
    ).toMatchObject({ allowed: false, code: 'health_pause_payment_observed' });
    expect(
      planHealthPause(held, from('2026-12-15', '2027-01-11'), current),
    ).toMatchObject({ allowed: false, code: 'health_pause_payment_observed' });
    expect(
      planHealthPause(held, from('2026-12-15', '2027-01-05'), current).allowed,
    ).toBe(true);
  });
});

describe('health pause and the normal pause', () => {
  const freeze = (
    state: 'requested' | 'approved',
    startsOn: string,
    endsOn: string,
  ) => ({
    id: 'freeze',
    subscriptionId: 'plan',
    state,
    startsOn: day(startsOn),
    endsOn: day(endsOn),
  });

  // Case 11.
  it('withdraws a request in review without touching the plan', () => {
    const result = allowed(
      facts({ freezes: [freeze('requested', '2027-01-20', '2027-01-26')] }),
      from('2026-12-22', '2026-12-31'),
    );

    expect(result.freezes).toEqual([{ id: 'freeze', effect: 'withdrawn' }]);
    expect(result.planEndsOn).toEqual(day('2027-02-18'));
  });

  // Case 12: +30, not +37.
  it('removes an approved one that has not started and takes back its days', () => {
    const result = allowed(
      facts({ freezes: [freeze('approved', '2027-01-07', '2027-01-13')] }),
      from('2026-12-22', '2027-01-20'),
    );

    expect(result.freezes).toEqual([{ id: 'freeze', effect: 'withdrawn' }]);
    expect(result.planEndsOn).toEqual(day('2027-03-03'));
  });

  it('keeps both when they do not cross', () => {
    const result = allowed(
      facts({ freezes: [freeze('approved', '2027-01-07', '2027-01-13')] }),
      from('2026-12-22', '2027-01-06'),
    );

    expect(result.freezes).toEqual([]);
    expect(result.planEndsOn).toEqual(day('2027-02-24'));
  });

  // Case 13: 15 to 29 Dec, ill from the 20th.
  it('ends a running one the day before', () => {
    const result = allowed(
      facts({ freezes: [freeze('approved', '2026-12-15', '2026-12-29')] }),
      from('2026-12-20', '2027-01-06'),
    );

    expect(result.freezes).toEqual([
      { id: 'freeze', effect: 'shortened', endsOn: day('2026-12-19') },
    ]);
    // 18 days of health pause, minus the 10 the normal one did not use.
    expect(result.planEndsOn).toEqual(day('2027-02-16'));
  });

  it('removes a running one it covers from its first day', () => {
    const result = allowed(
      facts({ freezes: [freeze('approved', '2026-12-15', '2026-12-29')] }),
      from('2026-12-10', '2027-01-06'),
    );

    expect(result.freezes).toEqual([{ id: 'freeze', effect: 'withdrawn' }]);
  });
});

describe('a health pause that is over', () => {
  it('is not changed', () => {
    expect(
      planHealthPause(
        facts(),
        from('2026-12-01', '2027-01-06'),
        from('2026-12-01', '2026-12-21'),
      ),
    ).toMatchObject({ allowed: false, code: 'health_pause_already_ended' });
  });
});
