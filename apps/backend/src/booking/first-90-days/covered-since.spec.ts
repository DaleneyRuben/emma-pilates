import { coveredSince } from './covered-since';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
const plan = (startsOn: string, endsOn: string) => ({
  startsOn: day(startsOn),
  endsOn: day(endsOn),
});
const today = day('2026-09-21');

describe('since when a Client has had a plan without a gap', () => {
  it.each([
    ['one plan', [plan('2026-09-10', '2026-10-09')], '2026-09-10'],
    [
      'renewals that follow one another',
      [
        plan('2026-08-31', '2026-09-29'),
        plan('2026-08-01', '2026-08-30'),
        plan('2026-07-02', '2026-07-31'),
      ],
      '2026-07-02',
    ],
    [
      'a plan bought after a gap',
      [plan('2026-05-01', '2026-05-30'), plan('2026-09-18', '2026-10-17')],
      '2026-09-18',
    ],
    [
      'the last day of her plan, with the next one paid',
      [plan('2026-08-23', '2026-09-21'), plan('2026-09-22', '2026-10-21')],
      '2026-08-23',
    ],
  ])('%s', (_, plans, since) => {
    expect(coveredSince(plans, today)).toEqual(day(since));
  });

  it.each([
    ['none', []],
    ['one that ended', [plan('2026-08-01', '2026-09-20')]],
    ['one to start', [plan('2026-09-22', '2026-10-21')]],
  ])('nothing with %s', (_, plans) => {
    expect(coveredSince(plans, today)).toBeNull();
  });
});
