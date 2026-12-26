import { wholePausesOf } from './whole-health-pause';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
const today = day('2026-10-01');

/** `[step, dates]`, or `[step, null]` when it was taken off in that step. */
type Step = [step: number, dates: string | null];

const instant = (step: number) => new Date(Date.UTC(2026, 8, 1, 10, step));
const rangeOf = (dates: string) => {
  const [startsOn, endsOn] = dates.split(' ').map((one) => day(`2026-${one}`));
  return { startsOn, endsOn };
};

const row = (id: string, ...steps: Step[]) => {
  const [last, dates] = steps.at(-1)!;
  const kept = steps.findLast(([, left]) => left !== null)![1]!;
  return {
    id,
    ...rangeOf(kept),
    deletedAt: dates === null ? instant(last) : null,
    planName: `Plan ${id}`,
    planEndsOnBefore: day('2026-11-01'),
    planEndsOn: day('2026-11-10'),
    history: steps.map(([step, left]) => ({
      changedAt: instant(step),
      dates: left === null ? null : rangeOf(left),
    })),
  };
};

const two = [['b', 'a']] as const;
const three = [
  ['b', 'a'],
  ['c', 'b'],
] as const;

const read = (
  rows: ReturnType<typeof row>[],
  splits: Parameters<typeof wholePausesOf>[1],
) =>
  Object.fromEntries(
    [...wholePausesOf(rows, splits, today)].map(([id, whole]) => [
      id,
      [whole.id, whole.state, ...whole.halves.map((half) => half.id)].join(' '),
    ]),
  );

describe('wholePausesOf', () => {
  it('joins the three rows two renewals left', () => {
    expect(
      read(
        [
          row('c', [3, '10-05 10-12']),
          row('a', [1, '09-20 10-12'], [2, '09-20 09-27']),
          row('b', [2, '09-28 10-12'], [3, '09-28 10-04']),
        ],
        three,
      ),
    ).toEqual({
      a: 'a active a b c',
      b: 'a active a b c',
      c: 'a active a b c',
    });
  });

  it('leaves two pauses once days open between the halves', () => {
    expect(
      read(
        [
          row('a', [1, '09-20 10-12'], [2, '09-20 09-27']),
          row('b', [2, '09-28 10-12'], [3, '10-05 10-12']),
        ],
        two,
      ),
    ).toEqual({ a: 'a ended a', b: 'b scheduled b' });
  });

  it('puts the halves taken off with the pause that ended in that step', () => {
    expect(
      read(
        [
          row('a', [1, '09-20 10-12'], [2, '09-20 09-27'], [4, '09-20 09-24']),
          row('b', [2, '09-28 10-12'], [3, '09-28 10-04'], [4, null]),
          row('c', [3, '10-05 10-12'], [4, null]),
        ],
        three,
      ),
    ).toEqual({ a: 'a ended a', b: 'a ended a', c: 'a ended a' });
  });

  it('keeps apart two pauses one void takes off in one step', () => {
    expect(
      read(
        [
          row('a', [1, '09-23 10-10'], [2, '09-23 09-27'], [4, null]),
          row('b', [2, '09-28 10-10'], [3, '10-05 10-10'], [4, null]),
        ],
        two,
      ),
    ).toEqual({ a: 'a removed a', b: 'b removed b' });
  });

  it('keeps apart a pause taken off in the step that joined two others', () => {
    expect(
      read(
        [
          row('a', [1, '09-18 10-04'], [2, '09-18 09-20'], [5, '09-18 09-24']),
          row('b', [2, '09-21 10-04'], [3, '09-21 09-24'], [5, null]),
          row('c', [3, '09-25 10-04'], [4, '10-05 10-14'], [5, null]),
        ],
        three,
      ),
    ).toEqual({ a: 'a ended a', b: 'a ended a', c: 'c removed c' });
  });

  it('keeps a half joined back with its pause, moved and then taken off', () => {
    const joined = row('b', [2, '09-28 10-02'], [3, null]);
    const moved: Step[] = [
      [1, '09-27 10-02'],
      [2, '09-27 09-27'],
      [3, '09-27 10-02'],
      [4, '10-09 10-17'],
    ];
    expect(read([row('a', ...moved), joined], two)).toEqual({
      a: 'a scheduled a',
      b: 'a scheduled a',
    });
    expect(read([row('a', ...moved, [5, null]), joined], two)).toEqual({
      a: 'a removed a',
      b: 'a removed a',
    });
  });

  it('keeps two when the one left grows over the days of the one taken off', () => {
    expect(
      read(
        [
          row('a', [1, '09-23 10-14'], [2, '09-23 09-27'], [5, '09-23 10-06']),
          row('b', [2, '09-28 10-14'], [3, '10-05 10-14'], [4, null]),
        ],
        two,
      ),
    ).toEqual({ a: 'a active a', b: 'b removed b' });
  });

  it('goes with the half it was joined to, wherever that one is now', () => {
    expect(
      read(
        [
          row('a', [1, '09-18 10-11'], [2, '09-18 09-20']),
          row(
            'b',
            [2, '09-21 10-11'],
            [3, '09-21 09-23'],
            [4, '09-21 10-11'],
            [5, '09-25 09-27'],
          ),
          row('c', [3, '09-24 10-11'], [4, null]),
        ],
        three,
      ),
    ).toEqual({ a: 'a ended a', b: 'b ended b', c: 'b ended b' });
  });

  it('says nothing of rows no renewal split', () => {
    expect(
      read([row('a', [1, '09-20 09-27']), row('b', [2, '09-28 10-04'])], []),
    ).toEqual({});
  });
});
