import {
  planHealthPause,
  planHealthPauseRemoval,
  type HealthPauseClass,
  type HealthPauseFacts,
  type HealthPausePlan,
} from './plan-health-pause';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
const at = (value: string) => new Date(`${value}T13:00:00.000Z`);

const plan = (overrides: Partial<HealthPausePlan>): HealthPausePlan => ({
  id: 'plan',
  kind: 'paid',
  startsOn: day('2026-11-11'),
  endsOn: day('2027-02-08'),
  held: false,
  classesLeft: 5,
  ...overrides,
});

const booked = (
  bookingId: string,
  date: string,
  subscriptionId = 'plan',
): HealthPauseClass => ({
  bookingId,
  subscriptionId,
  startsAt: at(date),
  state: 'booked',
  attendance: null,
});

const facts = (overrides: Partial<HealthPauseFacts>): HealthPauseFacts => ({
  now: at('2026-12-22'),
  plans: [plan({})],
  classes: [],
  sales: [],
  freezes: [],
  otherPauses: [],
  ...overrides,
});

const pause = { startsOn: day('2026-12-22'), endsOn: day('2027-01-20') };

describe('changing a pause that removed a normal one', () => {
  it('keeps the next plan as far from the plan as the grant left it', () => {
    const next = plan({
      id: 'next',
      startsOn: day('2027-02-09'),
      endsOn: day('2027-03-10'),
    });
    const granted = planHealthPause(
      facts({
        plans: [plan({}), next],
        freezes: [
          {
            id: 'freeze',
            subscriptionId: 'plan',
            state: 'approved',
            startsOn: day('2027-01-07'),
            endsOn: day('2027-01-13'),
          },
        ],
      }),
      pause,
    );
    // The seven days it had are gone from the plan before this change.
    const changed = planHealthPause(
      facts({
        plans: [plan({ endsOn: day('2027-02-01') }), next],
        withdrawnFreezeDays: new Map([['plan', 7]]),
      }),
      pause,
      pause,
    );

    for (const result of [granted, changed]) {
      expect(result).toMatchObject({
        planEndsOn: day('2027-03-03'),
        movedPlans: [{ id: 'next', startsOn: day('2027-03-04') }],
      });
    }
  });
});

describe('plans that are not paid', () => {
  it('cancels their future classes and leaves the missed ones spent', () => {
    const result = planHealthPause(
      facts({
        plans: [plan({}), plan({ id: 'pass', kind: 'guest_pass' })],
        classes: [
          booked('missed', '2026-12-20', 'pass'),
          booked('coming', '2026-12-23', 'pass'),
        ],
      }),
      { startsOn: day('2026-12-15'), endsOn: day('2027-01-06') },
    );

    expect(result).toMatchObject({
      returned: [{ bookingId: 'coming', cause: 'cancelled' }],
    });
  });
});

describe('an ended plan that shares days with the next one', () => {
  it('pauses the newest', () => {
    const result = planHealthPause(
      facts({
        plans: [
          plan({ id: 'ended', endsOn: day('2027-01-10') }),
          plan({ id: 'newest', startsOn: day('2026-12-01') }),
        ],
      }),
      pause,
    );

    expect(result).toMatchObject({ subscriptionId: 'newest', movedPlans: [] });
  });
});

describe('removing a pause that has not started', () => {
  it('cancels only what no plan covers any more', () => {
    expect(
      planHealthPauseRemoval(
        facts({
          plans: [plan({ endsOn: day('2027-01-05') })],
          classes: [booked('kept', '2027-01-05'), booked('gone', '2027-01-06')],
        }),
      ),
    ).toEqual([
      { bookingId: 'gone', subscriptionId: 'plan', cause: 'cancelled' },
    ]);
  });
});
