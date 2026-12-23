import {
  costInMonth,
  expectedRepeated,
  monthCosts,
  type MonthCostFacts,
} from './month-costs';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
const december = { from: day('2026-12-01'), until: day('2027-01-01') };

const facts = (rest: Partial<MonthCostFacts> = {}): MonthCostFacts => ({
  month: december,
  expenses: [],
  repeated: [],
  monthlySalaries: [],
  trainers: {
    classes: 143,
    classCentavos: 6_500,
    days: [],
    payees: [],
    drafts: null,
  },
  consultations: [],
  payments: [],
  paidPeriods: [],
  ...rest,
});

const rent = { id: 'rent', endedFrom: null, latestCentavos: 850_000 };
const paidRent = (amountCentavos: number) => ({
  amountCentavos,
  recurringExpenseId: 'rent',
});
const whole = (staffMemberId: string) => ({
  staffMemberId,
  from: december.from,
  until: december.until,
  evaluationId: null,
});
const loose = (staffMemberId: string, amountCentavos: number) => ({
  staffMemberId,
  amountCentavos,
  fromStatement: false,
});
const byStatement = (staffMemberId: string, amountCentavos: number) => ({
  staffMemberId,
  amountCentavos,
  fromStatement: true,
});

describe('the repeated expenses of a month', () => {
  const costs = (rest: Partial<MonthCostFacts>) => monthCosts(facts(rest));

  it('expects one the month does not have yet, at its latest amount', () => {
    const result = costs({ repeated: [rent] });
    expect(result.expected.repeatedExpensesCentavos).toBe(850_000);
    expect(result.registered.expensesCentavos).toBe(0);
  });

  it('counts only the real one once paid, whatever its amount', () => {
    const result = costs({ repeated: [rent], expenses: [paidRent(900_000)] });
    expect(result.registered.expensesCentavos).toBe(900_000);
    expect(result.expected.repeatedExpensesCentavos).toBe(0);
  });

  it('counts both when it was paid twice, and expects nothing more', () => {
    const result = costs({
      repeated: [rent],
      expenses: [paidRent(850_000), paidRent(100_000)],
    });
    expect(result.registered.expensesCentavos).toBe(950_000);
    expect(result.expected.repeatedExpensesCentavos).toBe(0);
  });

  it('does not take another expense for it', () => {
    const result = costs({
      repeated: [rent],
      expenses: [{ amountCentavos: 850_000, recurringExpenseId: null }],
    });
    expect(result.registered.expensesCentavos).toBe(850_000);
    expect(result.expected.repeatedExpensesCentavos).toBe(850_000);
  });

  it('stops expecting it from the month it was unmarked, not before', () => {
    const unmarkedIn = (month: string) =>
      costs({ repeated: [{ ...rent, endedFrom: day(month) }] }).expected
        .repeatedExpensesCentavos;
    expect(unmarkedIn('2026-12-01')).toBe(0);
    expect(unmarkedIn('2027-01-01')).toBe(850_000);
  });
});

describe('what a repeated expense is expected to cost', () => {
  const pays = (month: string, amountCentavos: number, voided = false) => ({
    month: day(month),
    amountCentavos,
    voided,
  });
  const november = day('2026-11-01');

  it('is what the month before it cost', () => {
    expect(
      expectedRepeated(
        [pays('2026-10-01', 800_000), pays('2026-11-01', 850_000)],
        december.from,
      ),
    ).toBe(850_000);
  });

  it('adds up a month paid in parts, in any order', () => {
    const parts = [pays('2026-11-01', 850_000), pays('2026-11-01', 100_000)];
    expect(expectedRepeated(parts, december.from)).toBe(950_000);
    expect(expectedRepeated([...parts].reverse(), december.from)).toBe(950_000);
  });

  it('skips a voided one while another is left', () => {
    const payments = [
      pays('2026-10-01', 800_000),
      pays('2026-11-01', 850_000, true),
    ];
    expect(expectedRepeated(payments, november)).toBe(800_000);
    expect(expectedRepeated(payments, december.from)).toBe(800_000);
  });

  it('is still pending when the only one is voided: only unmarking stops it', () => {
    const payments = [pays('2026-11-01', 850_000, true)];
    expect(expectedRepeated(payments, november)).toBe(850_000);
    expect(expectedRepeated(payments, december.from)).toBe(850_000);
  });

  it('is nothing for the months before the first one', () => {
    expect(
      expectedRepeated([pays('2026-12-01', 850_000)], november),
    ).toBeNull();
    expect(
      expectedRepeated([pays('2026-12-01', 850_000, true)], november),
    ).toBeNull();
  });
});

describe('the configured salaries of a month', () => {
  const reception = { staffMemberId: 'camila', amountCentavos: 340_000 };
  const costs = (rest: Partial<MonthCostFacts>) => {
    const { registered, expected } = monthCosts(
      facts({ monthlySalaries: [reception], ...rest }),
    );
    return [registered.salariesCentavos, expected.salariesCentavos];
  };

  it('expects one not paid yet', () => {
    expect(costs({})).toEqual([0, 340_000]);
  });

  it('expects the rest of one paid in parts, and nothing past its amount', () => {
    expect(costs({ payments: [loose('camila', 100_000)] })).toEqual([
      100_000, 240_000,
    ]);
    expect(
      costs({
        payments: [loose('camila', 100_000), loose('camila', 260_000)],
      }),
    ).toEqual([360_000, 0]);
  });

  it('counts only what was paid once its statement is approved', () => {
    expect(
      costs({
        payments: [byStatement('camila', 300_000)],
        paidPeriods: [whole('camila')],
      }),
    ).toEqual([300_000, 0]);
  });

  it('expects only the days another kind of pay does not cover', () => {
    // A Trainer until the 6th, on the salary since.
    expect(
      costs({
        paidPeriods: [
          {
            ...whole('camila'),
            from: day('2026-11-30'),
            until: day('2026-12-07'),
          },
        ],
      }),
    ).toEqual([0, Math.round((340_000 * 25) / 31)]);
    expect(
      costs({
        paidPeriods: [
          {
            staffMemberId: 'camila',
            from: day('2026-12-03'),
            until: day('2026-12-04'),
            evaluationId: 'one',
          },
        ],
      }),
    ).toEqual([0, 340_000]);
  });

  it('does not take another person’s payment for hers', () => {
    expect(costs({ payments: [loose('carolina', 350_000)] })).toEqual([
      350_000, 340_000,
    ]);
  });
});

describe('the Trainers of a month', () => {
  const daysOf = (
    shares: (date: number) => { staffMemberId: string; share: number }[],
  ) =>
    Array.from({ length: 31 }, (_, index) => ({
      day: new Date(Date.UTC(2026, 11, index + 1)),
      shares: shares(index + 1),
    }));
  const trainers: MonthCostFacts['trainers'] = {
    classes: 143,
    classCentavos: 6_500,
    days: daysOf(() => [
      { staffMemberId: 'emma', share: 20 / 33 },
      { staffMemberId: 'vale', share: 13 / 33 },
    ]),
    payees: ['emma', 'vale', 'sofia'],
    drafts: null,
  };
  const expected = (rest: Partial<MonthCostFacts>) =>
    monthCosts(facts({ trainers, ...rest })).expected.trainersCentavos;

  it('expects the planned classes at the base rate', () => {
    expect(expected({})).toBe(929_500);
  });

  it('expects only the others once one is paid for the month', () => {
    expect(
      expected({
        payments: [byStatement('emma', 600_000)],
        paidPeriods: [whole('emma')],
      }),
    ).toBe(Math.round((929_500 * 13) / 33));
  });

  it('expects the days her paid periods leave open', () => {
    // 1 to 15 of 31 days paid.
    expect(
      expected({
        paidPeriods: [{ ...whole('emma'), until: day('2026-12-16') }],
      }),
    ).toBe(Math.round((929_500 * 13) / 33 + (929_500 * 20 * 16) / (33 * 31)));
  });

  it('takes a week that began the month before only for its days here', () => {
    expect(
      expected({
        paidPeriods: [
          {
            ...whole('emma'),
            from: day('2026-11-30'),
            until: day('2026-12-07'),
          },
        ],
      }),
    ).toBe(Math.round((929_500 * 13) / 33 + (929_500 * 20 * 25) / (33 * 31)));
  });

  it('takes a payment without a statement off what is expected of her', () => {
    expect(expected({ payments: [loose('vale', 100_000)] })).toBe(829_500);
  });

  it('counts the plan’s classes once while nothing is published', () => {
    const none = { ...trainers, days: [] };
    expect(expected({ trainers: none })).toBe(929_500);
    expect(
      expected({ trainers: none, payments: [loose('emma', 100_000)] }),
    ).toBe(829_500);
    // Someone who is not a Trainer takes nothing off.
    expect(
      expected({ trainers: none, payments: [loose('camila', 100_000)] }),
    ).toBe(929_500);
  });

  it('counts a month once when one replaces another in the middle', () => {
    const replaced = {
      ...trainers,
      days: daysOf((date) => [
        { staffMemberId: date <= 15 ? 'emma' : 'vale', share: 1 },
      ]),
    };
    const result = monthCosts(
      facts({
        trainers: replaced,
        payments: [byStatement('emma', 450_000)],
        paidPeriods: [{ ...whole('emma'), until: day('2026-12-16') }],
      }),
    );
    expect(result.registered.salariesCentavos).toBe(450_000);
    expect(result.expected.trainersCentavos).toBe(
      Math.round((929_500 * 16) / 31),
    );
  });

  it('takes a substitute’s pay off the others’, who gave fewer classes', () => {
    expect(expected({ payments: [byStatement('sofia', 13_000)] })).toBe(
      916_500,
    );
  });

  it('takes nothing off for the settlement of one who already left', () => {
    expect(expected({ payments: [loose('sofia', 300_000)] })).toBe(929_500);
  });

  it('takes a payment without a statement off only once after a change of role', () => {
    const { expected: owed } = monthCosts(
      facts({
        trainers,
        monthlySalaries: [{ staffMemberId: 'vale', amountCentavos: 340_000 }],
        payments: [loose('vale', 100_000)],
      }),
    );
    expect(owed.salariesCentavos + owed.trainersCentavos).toBe(
      340_000 + 929_500 - 100_000,
    );
  });

  it('expects only the drafted statements once the month is over', () => {
    const over = { ...trainers, drafts: [] };
    expect(expected({ trainers: over })).toBe(0);
    expect(
      expected({
        trainers: {
          ...over,
          drafts: [{ staffMemberId: 'vale', amountCentavos: 80_000 }],
        },
        payments: [loose('vale', 30_000)],
      }),
    ).toBe(50_000);
  });
});

describe('the Nutritionist of a month', () => {
  const consultation = (evaluationId: string, date: string) => ({
    evaluationId,
    staffMemberId: 'gabriela',
    day: day(date),
    costCentavos: 5_000,
  });
  const consultations = [
    consultation('one', '2026-12-03'),
    consultation('two', '2026-12-10'),
  ];
  const costs = (rest: Partial<MonthCostFacts>) => {
    const { registered, expected } = monthCosts(
      facts({ consultations, ...rest }),
    );
    return [registered.salariesCentavos, expected.nutritionistCentavos];
  };

  it('expects each consultation until it is paid, never both', () => {
    expect(costs({})).toEqual([0, 10_000]);
    expect(
      costs({
        payments: [byStatement('gabriela', 6_000)],
        paidPeriods: [
          {
            staffMemberId: 'gabriela',
            from: day('2026-12-03'),
            until: day('2026-12-04'),
            evaluationId: 'one',
          },
        ],
      }),
    ).toEqual([6_000, 5_000]);
  });

  it('takes a month paid whole for all of them', () => {
    expect(
      costs({
        payments: [byStatement('gabriela', 10_000)],
        paidPeriods: [whole('gabriela')],
      }),
    ).toEqual([10_000, 0]);
  });

  it('takes one consultation’s payment only for that one, even the same day', () => {
    expect(
      costs({
        consultations: [
          consultation('one', '2026-12-03'),
          consultation('two', '2026-12-03'),
        ],
        paidPeriods: [
          {
            staffMemberId: 'gabriela',
            from: day('2026-12-03'),
            until: day('2026-12-04'),
            evaluationId: 'one',
          },
        ],
      }),
    ).toEqual([0, 5_000]);
  });
});

describe('the costs of a month together', () => {
  it('adds what is registered to what is expected', () => {
    const result = monthCosts(
      facts({
        repeated: [rent],
        expenses: [{ amountCentavos: 50_000, recurringExpenseId: null }],
        monthlySalaries: [{ staffMemberId: 'camila', amountCentavos: 340_000 }],
        payments: [loose('camila', 40_000)],
      }),
    );
    expect(result.totalCentavos).toBe(
      50_000 + 40_000 + 850_000 + 300_000 + 929_500,
    );
  });

  it('knows no costs for a month with no data: planned classes are no goal', () => {
    expect(monthCosts(facts()).known).toBe(false);
    expect(monthCosts(facts({ repeated: [rent] })).known).toBe(true);
    expect(monthCosts(facts({ payments: [loose('emma', 1)] })).known).toBe(
      true,
    );
  });
});

describe('what a Salary Payment costs a month', () => {
  const january = { from: day('2027-01-01'), until: day('2027-02-01') };

  it('is all of it in the month its statement covers, though paid the next', () => {
    const payment = {
      amountCentavos: 340_000,
      paidOn: day('2027-01-02'),
      covers: december,
    };
    expect(costInMonth(payment, december)).toBe(340_000);
    expect(costInMonth(payment, january)).toBe(0);
  });

  it('is split by days between the two months a week covers, to the centavo', () => {
    const payment = {
      amountCentavos: 100_000,
      paidOn: day('2027-01-04'),
      covers: { from: day('2026-12-28'), until: day('2027-01-04') },
    };
    expect(costInMonth(payment, december)).toBe(57_143);
    expect(costInMonth(payment, january)).toBe(42_857);
  });

  it('is in the month it was paid without a statement', () => {
    const payment = {
      amountCentavos: 100_000,
      paidOn: day('2026-12-31'),
      covers: null,
    };
    expect(costInMonth(payment, december)).toBe(100_000);
    expect(costInMonth(payment, january)).toBe(0);
  });
});
