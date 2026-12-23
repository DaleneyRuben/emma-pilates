import { healthPauseBlocker } from './health-pause-blocker';
import type { HealthPauseClass, HealthPauseFacts } from './plan-health-pause';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

const facts = (
  plan: Partial<HealthPauseFacts['plans'][number]> = {},
  classes: Partial<HealthPauseClass>[] = [],
): HealthPauseFacts => ({
  now: new Date('2026-12-22T16:00:00.000Z'),
  plans: [
    {
      id: 'plan',
      kind: 'paid',
      held: false,
      startsOn: day('2026-12-01'),
      endsOn: day('2026-12-30'),
      classesLeft: 3,
      ...plan,
    },
  ],
  classes: classes.map((booking, index) => ({
    bookingId: `booking-${index}`,
    subscriptionId: 'plan',
    startsAt: new Date('2026-12-10T22:00:00.000Z'),
    state: 'booked',
    attendance: null,
    ...booking,
  })),
  sales: [],
  freezes: [],
  otherPauses: [],
});

describe('healthPauseBlocker', () => {
  it('finds nothing against a plan with classes', () => {
    expect(healthPauseBlocker(facts())).toBeNull();
  });

  it('says when a payment is under observation', () => {
    expect(healthPauseBlocker(facts({ held: true }))).toBe(
      'health_pause_payment_observed',
    );
  });

  it('says when no class is left, counting those that would come back', () => {
    const spent = { classesLeft: 0 };
    expect(healthPauseBlocker(facts(spent, [{ attendance: 'attended' }]))).toBe(
      'health_pause_no_classes_left',
    );
    expect(
      healthPauseBlocker(
        facts(spent, [
          { attendance: 'attended' },
          {
            attendance: 'no_show',
            startsAt: new Date('2026-12-15T22:00:00.000Z'),
          },
        ]),
      ),
    ).toBeNull();
  });

  it('says when there is no plan a pause could start in', () => {
    expect(healthPauseBlocker(facts({ kind: 'guest_pass' }))).toBe(
      'health_pause_no_plan',
    );
    expect(
      healthPauseBlocker(
        facts({}, [
          {
            attendance: 'attended',
            startsAt: new Date('2026-12-30T22:00:00.000Z'),
          },
        ]),
      ),
    ).toBe('health_pause_no_plan');
  });
});
