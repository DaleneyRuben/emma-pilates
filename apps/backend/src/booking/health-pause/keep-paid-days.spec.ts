import { daysOf } from '../studio-closures/closed-days';
import { keepPaidDays } from './keep-paid-days';

const range = (startsOn: string, endsOn: string) => ({
  startsOn: new Date(startsOn),
  endsOn: new Date(endsOn),
});
const plan = (id: string, startsOn: string, endsOn: string) => ({
  id,
  ...range(startsOn, endsOn),
});
const off = (...ranges: [string, string][]) =>
  new Set(ranges.flatMap((one) => daysOf(range(...one))));
const nothing = { cut: new Set<string>(), soldFor: new Map<string, Date>() };

describe('keepPaidDays', () => {
  const before = {
    plans: [
      plan('one', '2026-09-01', '2026-09-30'),
      plan('two', '2026-10-01', '2026-10-30'),
    ],
    daysOff: off(),
  };

  it('changes nothing while no plan is short', () => {
    const after = {
      plans: [plan('one', '2026-09-01', '2026-10-05'), before.plans[1]],
      daysOff: off(),
    };
    expect(keepPaidDays(before, after, nothing)).toEqual([]);
  });

  it('gives each plan its days when a pause passes from one to the other', () => {
    const daysOff = off(['2026-10-01', '2026-10-05']);
    const after = {
      plans: [
        plan('one', '2026-09-03', '2026-10-02'),
        plan('two', '2026-10-03', '2026-11-04'),
      ],
      daysOff,
    };
    expect(keepPaidDays(before, after, nothing)).toEqual([
      plan('one', '2026-09-03', '2026-10-07'),
      plan('two', '2026-10-08', '2026-11-06'),
    ]);
  });

  it('brings the next plan back with the one before, not beyond its sale', () => {
    const after = {
      plans: [
        plan('one', '2026-09-01', '2026-10-10'),
        plan('two', '2026-10-11', '2026-10-30'),
      ],
      daysOff: off(),
    };
    const soldFor = new Map([['two', new Date('2026-10-04')]]);
    expect(keepPaidDays(before, after, { ...nothing, soldFor })).toEqual([
      plan('one', '2026-09-01', '2026-09-30'),
      plan('two', '2026-10-04', '2026-11-02'),
    ]);
  });

  it('leaves a plan a sale cut as it is', () => {
    const after = {
      plans: [
        plan('one', '2026-09-01', '2026-09-20'),
        plan('two', '2026-09-21', '2026-10-10'),
      ],
      daysOff: off(),
    };
    const facts = { ...nothing, cut: new Set(['one']) };
    expect(keepPaidDays(before, after, facts)).toEqual([
      plan('two', '2026-09-21', '2026-10-20'),
    ]);
  });
});
