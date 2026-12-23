import {
  openTrainerDues,
  statementDue,
  unstatedSalaryDues,
} from './staff-dues';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
const weekly = [
  {
    period: 'WEEKLY' as const,
    effectiveFrom: day('2026-11-30'),
    createdAt: day('2026-11-01'),
  },
];
const january = { from: day('2027-01-01'), until: day('2027-02-01') };
const line = (kind: string, amountCentavos = 6_500) => ({
  kind,
  amountCentavos,
});
const statement = (rest: object = {}) => ({
  staffMemberId: 'emma',
  role: 'TRAINER',
  periodStart: day('2027-01-04'),
  periodEnd: day('2027-01-11'),
  evaluationId: null,
  totalCentavos: 13_000,
  lines: [line('CLASS'), line('CLASS')],
  ...rest,
});

describe('what a statement still to pay is due', () => {
  it('is due the day Sueldos lets it be paid', () => {
    expect(statementDue(statement(), 6_500)).toMatchObject({
      kind: 'trainers',
      dueOn: day('2027-01-11'),
      amountCentavos: 13_000,
      classes: 2,
      estimated: false,
    });
    // The Coordinator's waits for the renewals of the month.
    expect(
      statementDue(
        statement({
          role: 'COORDINATOR',
          periodStart: day('2026-12-01'),
          periodEnd: day('2027-01-01'),
        }),
        6_500,
      ),
    ).toMatchObject({ kind: 'salaries', dueOn: day('2027-01-08'), classes: 0 });
    expect(
      statementDue(
        statement({ role: 'NUTRITIONIST', evaluationId: 'one' }),
        6_500,
      ),
    ).toMatchObject({ kind: 'nutritionist', dueOn: day('2027-01-04') });
  });

  it('pays the class whose attendance nobody saved yet, and counts no commission as a class', () => {
    expect(
      statementDue(
        statement({
          totalCentavos: 6_500 + 9_000 + 2_500,
          lines: [
            line('CLASS'),
            line('ATTENDANCE_PENDING', 0),
            line('COMMISSION', 9_000),
            line('MINIMUM_NOT_MET', 2_500),
          ],
        }),
        6_500,
      ),
    ).toMatchObject({ amountCentavos: 24_500, classes: 2 });
  });
});

describe('the pay of a Trainer whose period is not over', () => {
  // Wednesday 20 January; the open week is 18 to 24, then 25 to 31.
  const open = (rest: Partial<Parameters<typeof openTrainerDues>[0]> = {}) =>
    openTrainerDues({
      staffMemberId: 'emma',
      rows: weekly,
      month: january,
      today: day('2027-01-20'),
      statements: [],
      sessionDays: [
        '2027-01-11',
        '2027-01-18',
        '2027-01-19',
        '2027-01-22',
        '2027-01-26',
      ].map(day),
      classCentavos: 6_500,
      ...rest,
    });

  it('expects its classes by period, the week that ends the month in the next', () => {
    expect(open()).toEqual([
      expect.objectContaining({
        begins: day('2027-01-18'),
        dueOn: day('2027-01-25'),
        amountCentavos: 19_500,
        classes: 3,
        estimated: true,
      }),
      expect.objectContaining({
        begins: day('2027-01-25'),
        dueOn: day('2027-02-01'),
        amountCentavos: 6_500,
      }),
    ]);
  });

  it('takes what the draft already has and adds the classes to come', () => {
    const [first] = open({
      statements: [
        {
          ...statement({
            periodStart: day('2027-01-18'),
            periodEnd: day('2027-01-25'),
            totalCentavos: 8_100 + 12_000,
            lines: [line('CLASS', 8_100), line('COMMISSION', 12_000)],
          }),
          paid: false,
        },
      ],
    });
    expect(first).toMatchObject({
      amountCentavos: 20_100 + 2 * 6_500,
      classes: 3,
    });
  });

  it('leaves out the days paid or drafted apart', () => {
    const [first] = open({
      statements: [
        {
          ...statement({
            periodStart: day('2027-01-18'),
            periodEnd: day('2027-01-20'),
          }),
          paid: true,
        },
      ],
    });
    expect(first).toMatchObject({
      begins: day('2027-01-20'),
      amountCentavos: 6_500,
      classes: 1,
    });
  });
});

describe('a salary whose month has no statement yet', () => {
  const december = { from: day('2026-12-01'), until: day('2027-01-01') };
  const salaried = [
    { staffMemberId: 'camila', role: 'ASSISTANT', amountCentavos: 310_000 },
    { staffMemberId: 'carolina', role: 'COORDINATOR', amountCentavos: 400_000 },
  ];

  it('is the configured amount, due the day it can be paid', () => {
    expect(unstatedSalaryDues(salaried, december, [])).toEqual([
      expect.objectContaining({
        amountCentavos: 310_000,
        dueOn: day('2027-01-01'),
      }),
      expect.objectContaining({
        amountCentavos: 400_000,
        dueOn: day('2027-01-08'),
      }),
    ]);
  });

  it('is nothing with a statement, and the days left with a shorter one', () => {
    const covering = (from: string, until: string, evaluationId = null) => ({
      staffMemberId: 'camila',
      periodStart: day(from),
      periodEnd: day(until),
      evaluationId,
    });
    const amounts = (statements: ReturnType<typeof covering>[]) =>
      unstatedSalaryDues([salaried[0]], december, statements).map(
        (due) => due.amountCentavos,
      );
    expect(amounts([covering('2026-12-01', '2027-01-01')])).toEqual([]);
    expect(amounts([covering('2026-11-30', '2026-12-11')])).toEqual([210_000]);
  });
});
