import { closePlans } from './close-plans';

const day = (value: string): Date => new Date(`${value}T00:00:00.000Z`);
const plan = (id: string, startsOn: string, endsOn: string) => ({
  id,
  startsOn: day(startsOn),
  endsOn: day(endsOn),
});
const civil = (date: Date): string => date.toISOString().slice(0, 10);

const close = (
  plans: ReturnType<typeof plan>[],
  closed: string,
  sales: { id: string; kind: 'payment'; startsOn: Date }[] = [],
) => {
  const outcome = closePlans({
    plans,
    sales,
    paused: new Set(),
    before: new Set(),
    after: new Set([day(closed).getTime()]),
  });
  return {
    plans: Object.fromEntries(
      outcome.plans.map(({ id, startsOn, endsOn }) => [
        id,
        `${civil(startsOn)} → ${civil(endsOn)}`,
      ]),
    ),
    sales: outcome.sales.map((sale) => civil(sale.startsOn)),
  };
};

describe('closing days with plans that share days', () => {
  // Audit finding 4-03: her Guest Pass opened over the Plan she had bought.
  const pass = plan('pass', '2026-09-21', '2026-10-20');
  const paid = plan('paid', '2026-09-24', '2026-10-23');

  it('gives each its day and leaves the start she bought', () => {
    expect(close([pass, paid], '2026-10-05').plans).toEqual({
      pass: '2026-09-21 → 2026-10-21',
      paid: '2026-09-24 → 2026-10-24',
    });
  });

  it('makes the next plan and a sale follow the last to end', () => {
    expect(
      close(
        [pass, paid, plan('next', '2026-10-24', '2026-11-22')],
        '2026-10-05',
        [{ id: 'sale', kind: 'payment', startsOn: day('2026-11-23') }],
      ),
    ).toEqual({
      plans: {
        pass: '2026-09-21 → 2026-10-21',
        paid: '2026-09-24 → 2026-10-24',
        next: '2026-10-25 → 2026-11-23',
      },
      sales: ['2026-11-24'],
    });
  });
});
