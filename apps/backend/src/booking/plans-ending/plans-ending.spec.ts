import { plansEnding, type RunningPlan } from './plans-ending';

const day = (civilDate: string) => new Date(`${civilDate}T00:00:00.000Z`);
const today = day('2026-11-27');

const plan = (
  name: string,
  endsOn: string,
  classesLeft = 9,
  extra: Partial<RunningPlan> = {},
): RunningPlan => ({
  clientId: name,
  name,
  photo: null,
  phone: null,
  startsOn: day('2026-11-01'),
  planEndsOn: day(endsOn),
  classesLeft,
  hasNextPlan: false,
  paused: false,
  founderGapDays: null,
  ...extra,
});

const groups = (plans: RunningPlan[]) =>
  plansEnding(plans, today).map((item) => [item.name, item.group]);

describe('plans about to end', () => {
  it('groups by how soon, both ends included, the soonest first', () => {
    expect(
      groups([
        plan('30 días', '2026-12-27'),
        plan('31 días', '2026-12-28'),
        plan('16 días', '2026-12-13'),
        plan('15 días', '2026-12-12'),
        plan('8 días', '2026-12-05'),
        plan('7 días', '2026-12-04'),
        plan('Hoy', '2026-11-27'),
        plan('Ayer', '2026-11-26'),
      ]),
    ).toEqual([
      ['Hoy', 'within_7_days'],
      ['7 días', 'within_7_days'],
      ['8 días', 'within_15_days'],
      ['15 días', 'within_15_days'],
      ['16 días', 'within_30_days'],
      ['30 días', 'within_30_days'],
    ]);
  });

  it('puts two classes or fewer first, however far the plan ends', () => {
    expect(
      groups([
        plan('Dos', '2027-02-10', 2),
        plan('Tres', '2027-02-10', 3),
        plan('Ninguna', '2026-12-20', 0),
      ]),
    ).toEqual([
      ['Ninguna', 'within_7_days'],
      ['Dos', 'within_7_days'],
    ]);
  });

  it.each<[string, Partial<RunningPlan>]>([
    ['already paid the next one', { hasNextPlan: true }],
    ['is paused', { paused: true }],
    ['has a plan that has not started', { startsOn: day('2026-11-28') }],
  ])('leaves out who %s', (_reason, extra) => {
    expect(groups([plan('Lucía', '2026-11-30', 2, extra)])).toEqual([]);
  });

  it('says until when a founder keeps the discount', () => {
    const [item] = plansEnding(
      [plan('Gabriela', '2026-12-01', 3, { founderGapDays: 7 })],
      today,
    );
    expect(item?.discountUntil).toEqual(day('2026-12-09'));
    expect(
      plansEnding([plan('Lucía', '2026-11-30')], today)[0]?.discountUntil,
    ).toBeNull();
  });
});
