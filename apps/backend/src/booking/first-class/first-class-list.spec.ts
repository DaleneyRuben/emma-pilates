import {
  firstClassList,
  type FirstClassCandidate,
  type MarkedClass,
} from './first-class-list';

const today = new Date('2026-11-27T00:00:00.000Z');
const day = (civilDate: string) => new Date(`${civilDate}T00:00:00.000Z`);
// 10:00 in Bolivia.
const at = (civilDate: string) => new Date(`${civilDate}T14:00:00.000Z`);

const marked = (
  civilDate: string,
  attended: boolean,
  origin: MarkedClass['origin'] = 'single_class',
): MarkedClass => ({
  startsAt: at(civilDate),
  attended,
  origin,
  hostName: origin === 'guest' ? 'Mariana Quiroga' : null,
  classTypeName: 'Reformer',
  trainerName: 'Daniela Ortiz',
});

const person = (
  name: string,
  classes: MarkedClass[],
  extra: Partial<FirstClassCandidate> = {},
): FirstClassCandidate => ({
  clientId: name,
  name,
  photo: null,
  phone: '+59170000031',
  classes,
  boughtPlan: false,
  hasUpcomingClass: false,
  lastContactedAt: null,
  paused: false,
  onAnotherList: false,
  ...extra,
});

const names = (candidates: FirstClassCandidate[]) => {
  const { missed, came } = firstClassList(candidates, today);
  return {
    missed: missed.map((item) => item.name),
    came: came.map((item) => item.name),
  };
};

describe('first class list', () => {
  it('splits who missed the first class from who came, newest first', () => {
    expect(
      names([
        person('Pamela', [marked('2026-11-25', false)]),
        person('Abril', [marked('2026-11-26', false, 'guest')]),
        person('Noelia', [marked('2026-11-21', true)]),
        person('Camila', [marked('2026-11-24', true, 'guest')]),
      ]),
    ).toEqual({ missed: ['Abril', 'Pamela'], came: ['Camila', 'Noelia'] });
  });

  it('says how each person came and to which class', () => {
    const { missed } = firstClassList(
      [person('Abril', [marked('2026-11-26', false, 'guest')])],
      today,
    );

    expect(missed).toEqual([
      {
        clientId: 'Abril',
        name: 'Abril',
        photo: null,
        phone: '+59170000031',
        attended: false,
        origin: 'guest',
        hostName: 'Mariana Quiroga',
        startsAt: at('2026-11-26'),
        classTypeName: 'Reformer',
        trainerName: 'Daniela Ortiz',
      },
    ]);
  });

  it('counts somebody who missed one and came to the next as having come', () => {
    expect(
      names([
        person('Lucía', [
          marked('2026-11-20', false),
          marked('2026-11-23', true),
          marked('2026-11-25', false),
        ]),
      ]),
    ).toEqual({ missed: [], came: ['Lucía'] });
  });

  it.each<[string, Partial<FirstClassCandidate>]>([
    ['bought a plan', { boughtPlan: true }],
    ['was contacted after the class', { lastContactedAt: at('2026-11-25') }],
    ['is paused', { paused: true }],
    ['is already on another list', { onAnotherList: true }],
  ])('leaves out somebody who %s', (_reason, extra) => {
    expect(
      names([person('Camila', [marked('2026-11-24', true)], extra)]),
    ).toEqual({ missed: [], came: [] });
  });

  it('keeps somebody contacted before the class', () => {
    expect(
      names([
        person('Camila', [marked('2026-11-24', true)], {
          lastContactedAt: at('2026-11-20'),
        }),
      ]).came,
    ).toEqual(['Camila']);
  });

  it('does not offer a new time to somebody who already has one', () => {
    const extra = { hasUpcomingClass: true };
    expect(
      names([
        person('Abril', [marked('2026-11-26', false)], extra),
        person('Camila', [marked('2026-11-24', true)], extra),
      ]),
    ).toEqual({ missed: [], came: ['Camila'] });
  });

  it('keeps each person until 30 days after the class', () => {
    expect(
      names([
        person('Day 30', [marked('2026-10-28', true)]),
        person('Day 31', [marked('2026-10-27', true)]),
      ]).came,
    ).toEqual(['Day 30']);
  });

  it('never lists free access or a class of a plan', () => {
    expect(
      names([
        person('Cortesía', [marked('2026-11-24', true, 'courtesy')]),
        person('Plan', [marked('2026-11-24', false, 'other')], {
          boughtPlan: true,
        }),
      ]),
    ).toEqual({ missed: [], came: [] });
  });

  it('counts who came for the first time this month, bought or not', () => {
    const { month } = firstClassList(
      [
        person('Compró', [marked('2026-11-10', true)], { boughtPlan: true }),
        person('Con plan', [marked('2026-11-12', true, 'other')], {
          boughtPlan: true,
        }),
        person('Contactada', [marked('2026-11-24', true)], {
          lastContactedAt: at('2026-11-25'),
        }),
        person('Faltó', [marked('2026-11-24', false)]),
        person('Cortesía', [marked('2026-11-24', true, 'courtesy')]),
        person('Cortesía y plan', [marked('2026-11-05', true, 'courtesy')], {
          boughtPlan: true,
        }),
        person('Venta anulada', [marked('2026-11-24', true, 'other')]),
        person('Octubre', [
          marked('2026-10-30', true),
          marked('2026-11-03', true),
        ]),
      ],
      today,
    );

    expect(month).toEqual({ came: 3, bought: 2, withoutPlan: 1 });
  });

  it('starts the count again on the first day of a month', () => {
    const { month, came } = firstClassList(
      [
        person('Noviembre', [marked('2026-11-30', true)]),
        person('Diciembre', [marked('2026-12-01', true)]),
        person('Diciembre dos', [marked('2026-12-01', true)]),
      ],
      new Date('2026-12-01T00:00:00.000Z'),
    );

    expect(month).toEqual({ came: 2, bought: 0, withoutPlan: 2 });
    expect(came).toHaveLength(3);
  });

  it('counts an evening class on its own day in Bolivia', () => {
    // 21:00 on 30 November, already December in UTC.
    const evening = new Date('2026-12-01T01:00:00.000Z');
    const late = (startsAt: Date) => ({
      ...marked('2026-11-30', true),
      startsAt,
    });

    expect(
      firstClassList([person('Noche', [late(evening)])], day('2026-11-30'))
        .month.came,
    ).toBe(1);
    expect(
      firstClassList([person('Noche', [late(evening)])], day('2026-12-01'))
        .month.came,
    ).toBe(0);
    expect(
      firstClassList([person('Noche', [late(evening)])], day('2026-12-31'))
        .came,
    ).toEqual([]);
  });
});
