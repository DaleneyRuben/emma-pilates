import {
  monthCosts,
  payStartsNextMonth,
  type MonthCostFacts,
  type StaffDue,
} from './month-costs';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
const monthOf = (from: string, until: string) => ({
  from: day(from),
  until: day(until),
});
const january = monthOf('2027-01-01', '2027-02-01');
const february = monthOf('2027-02-01', '2027-03-01');

const facts = (rest: Partial<MonthCostFacts> = {}): MonthCostFacts => ({
  month: january,
  today: day('2027-01-10'),
  expenses: [],
  repeated: [],
  dues: [],
  payments: [],
  ...rest,
});
// A month's salary, paid from the first of the next one.
const salary = (
  staffMemberId: string,
  begins: string,
  dueOn: string,
  amountCentavos = 400_000,
): StaffDue => ({
  staffMemberId,
  kind: 'salaries',
  begins: day(begins),
  // The Coordinator's waits a week past the end.
  ends: day(dueOn.replace(/-08$/, '-01')),
  dueOn: day(dueOn),
  amountCentavos,
  classes: 0,
  estimated: false,
});
const classes = (
  staffMemberId: string,
  begins: string,
  dueOn: string,
  rest: Partial<StaffDue> = {},
): StaffDue => ({
  ...salary(staffMemberId, begins, dueOn, 900_000),
  kind: 'trainers',
  classes: 100,
  ...rest,
});
const rent = { amountCentavos: 800_000 };
const paid = (staffMemberId: string, paidOn: string, amount: number) => ({
  staffMemberId,
  kind: 'salaries' as const,
  paidOn: day(paidOn),
  amountCentavos: amount,
  loose: false,
});
const loose = (staffMemberId: string, paidOn: string, amount: number) => ({
  ...paid(staffMemberId, paidOn, amount),
  loose: true,
});
const december = [
  salary('carolina', '2026-12-01', '2027-01-08'),
  classes('emma', '2026-12-01', '2027-01-01'),
];
const ofJanuary = [
  salary('carolina', '2027-01-01', '2027-02-08'),
  classes('emma', '2027-01-01', '2027-02-01'),
];

describe('the expenses of a month', () => {
  it('counts the ones registered and the repeated ones still to pay, also once it is over', () => {
    const month = {
      expenses: [{ amountCentavos: 900_000 }, { amountCentavos: 100_000 }],
      repeated: [rent],
    };
    for (const today of ['2027-01-10', '2027-02-10']) {
      const result = monthCosts(facts({ ...month, today: day(today) }));
      expect(result.registered.expensesCentavos).toBe(1_000_000);
      expect(result.expected.repeatedExpensesCentavos).toBe(800_000);
    }
  });
});

// The owner, 2026-12-23: the pay of the staff counts in the month it is paid.
describe('the pay of the staff', () => {
  it('is expected in the month it can be paid, not in the one worked', () => {
    const { expected, totalCentavos } = monthCosts(
      facts({ repeated: [rent], dues: [...december, ...ofJanuary] }),
    );
    expect(expected.salariesCentavos).toBe(400_000);
    expect(expected.trainersCentavos).toBe(900_000);
    expect(totalCentavos).toBe(2_100_000);
  });

  it('is only the rent in an opening month, and the pay comes the next', () => {
    const opening = [
      ofJanuary[0],
      { ...ofJanuary[1], amountCentavos: 406_452 },
    ];
    expect(
      monthCosts(facts({ repeated: [rent], dues: opening })).totalCentavos,
    ).toBe(800_000);
    expect(
      monthCosts(
        facts({
          month: february,
          today: day('2027-02-01'),
          repeated: [rent],
          dues: opening,
        }),
      ).totalCentavos,
    ).toBe(1_606_452);
  });

  it('is counted once when it is paid, whatever period it covers', () => {
    const result = monthCosts(
      facts({
        repeated: [rent],
        // Neither is owed any more.
        dues: [],
        payments: [
          paid('carolina', '2027-01-08', 410_000),
          paid('emma', '2027-01-02', 900_000),
          paid('emma', '2027-02-02', 900_000),
          paid('emma', '2026-12-31', 900_000),
        ],
      }),
    );
    expect(result.registered.salariesCentavos).toBe(1_310_000);
    expect(result.totalCentavos).toBe(2_110_000);
  });

  it('unpaid after its month is expected in the current one only', () => {
    const late = { repeated: [rent], dues: [...december, ...ofJanuary] };
    const today = day('2027-02-10');
    expect(monthCosts(facts({ ...late, today })).totalCentavos).toBe(800_000);
    const now = monthCosts(facts({ ...late, today, month: february }));
    expect(now.totalCentavos).toBe(800_000 + 1_300_000 + 1_300_000);
    expect(now.unpaidSalaryMonths).toEqual([
      day('2026-12-01'),
      day('2027-01-01'),
    ]);
  });
});

describe('a payment made by hand', () => {
  const both = [
    salary('carolina', '2027-01-01', '2027-02-08'),
    salary('carolina', '2026-12-01', '2027-01-08'),
  ];
  const inFebruary = (rest: Partial<MonthCostFacts>) =>
    monthCosts(facts({ month: february, today: day('2027-02-10'), ...rest }))
      .expected.salariesCentavos;

  it('before the month ends pays that month, so the next expects nothing', () => {
    const early = {
      dues: [both[0]],
      payments: [loose('carolina', '2027-01-25', 400_000)],
    };
    expect(monthCosts(facts(early)).totalCentavos).toBe(400_000);
    expect(inFebruary(early)).toBe(0);
  });

  it('pays the oldest one first, in parts, and passes on what is left', () => {
    const payments = [loose('carolina', '2027-01-25', 100_000)];
    expect(
      monthCosts(facts({ dues: both, payments })).expected.salariesCentavos,
    ).toBe(300_000);
    expect(
      inFebruary({
        dues: both,
        payments: [...payments, loose('carolina', '2027-02-03', 350_000)],
      }),
    ).toBe(350_000);
  });

  it('is the part missing from a pay settled later, not the next one’s', () => {
    // 1.000 of January's 4.000 on the 3rd, and its statement for 3.000 on
    // the 8th.
    const march = monthOf('2027-03-01', '2027-04-01');
    const { expected } = monthCosts(
      facts({
        month: march,
        today: day('2027-03-02'),
        dues: [
          {
            ...salary('carolina', '2027-01-01', '2027-02-08', 100_000),
            settledOn: day('2027-02-08'),
          },
          salary('carolina', '2027-02-01', '2027-03-08'),
        ],
        payments: [
          loose('carolina', '2027-02-03', 100_000),
          paid('carolina', '2027-02-08', 300_000),
        ],
      }),
    );
    expect(expected.salariesCentavos).toBe(400_000);
  });

  it('settles nothing more of a pay approved for less', () => {
    const settled = {
      ...salary('carolina', '2026-12-01', '2027-01-08', 50_000),
      settledOn: day('2027-01-08'),
    };
    const result = monthCosts(facts({ dues: [settled] }));
    expect(result.expected.salariesCentavos).toBe(0);
    expect(result.unpaidSalaryMonths).toEqual([]);
    // What is paid after it is the next one's, all of it.
    expect(
      inFebruary({
        dues: [settled, both[0]],
        payments: [loose('carolina', '2027-01-25', 400_000)],
      }),
    ).toBe(0);
  });

  it('never pays a period that had not begun, nor someone else’s', () => {
    expect(
      inFebruary({
        dues: [both[0]],
        payments: [
          loose('carolina', '2026-12-31', 400_000),
          loose('camila', '2027-01-25', 400_000),
        ],
      }),
    ).toBe(400_000);
  });

  it('counts once for someone owed two kinds of pay', () => {
    const { expected } = monthCosts(
      facts({
        dues: [
          salary('vale', '2026-12-16', '2027-01-01'),
          classes('vale', '2026-12-01', '2026-12-16'),
        ],
        payments: [loose('vale', '2027-01-02', 1_000_000)],
      }),
    );
    expect(expected.trainersCentavos).toBe(0);
    expect(expected.salariesCentavos).toBe(300_000);
  });
});

describe('the classes and consultations still to pay', () => {
  it('names the month of the classes when every period is over', () => {
    const result = monthCosts(facts({ dues: december }));
    expect(result.unpaidClasses).toEqual({
      count: 100,
      estimated: false,
      month: day('2026-12-01'),
    });
    expect(result.unpaidSalaryMonths).toEqual([day('2026-12-01')]);
  });

  it('is an estimate, without a month, while a week is not over', () => {
    const result = monthCosts(
      facts({
        dues: [
          december[1],
          classes('vale', '2027-01-25', '2027-01-30', {
            classes: 12,
            estimated: true,
          }),
        ],
      }),
    );
    expect(result.unpaidClasses).toEqual({
      count: 112,
      estimated: true,
      month: null,
    });
  });

  it('names no month when they are of two', () => {
    const result = monthCosts(
      facts({
        dues: [december[1], classes('vale', '2027-01-04', '2027-01-11')],
      }),
    );
    expect(result.unpaidClasses).toMatchObject({ count: 200, month: null });
  });

  it('names no month for a week of two', () => {
    const week = classes('vale', '2026-12-28', '2027-01-04');
    expect(
      monthCosts(facts({ dues: [december[1], week] })).unpaidClasses.month,
    ).toBeNull();
    expect(monthCosts(facts({ dues: [week] })).unpaidClasses.month).toBeNull();
  });

  it('counts each consultation, on its day', () => {
    const consultation = (on: string): StaffDue => ({
      ...salary('gabriela', on, on, 5_000),
      kind: 'nutritionist',
    });
    const result = monthCosts(
      facts({
        dues: [consultation('2027-01-05'), consultation('2027-01-20')],
      }),
    );
    expect(result.expected.nutritionistCentavos).toBe(10_000);
    expect(result.unpaidConsultations).toBe(2);
  });
});

describe('a month without costs of its own', () => {
  it('is not known by an estimate of classes alone', () => {
    const known = (rest: Partial<MonthCostFacts>) =>
      monthCosts(facts(rest)).known;
    expect(known({})).toBe(false);
    expect(
      known({
        dues: [
          classes('vale', '2027-01-25', '2027-01-30', { estimated: true }),
        ],
      }),
    ).toBe(false);
    expect(
      known({
        dues: [
          {
            ...salary('gabriela', '2027-01-05', '2027-01-05', 5_000),
            kind: 'nutritionist',
          },
        ],
      }),
    ).toBe(false);
    expect(known({ repeated: [rent] })).toBe(true);
    expect(known({ dues: december })).toBe(true);
    expect(known({ payments: [paid('emma', '2027-01-02', 1)] })).toBe(true);
    // Paid, a consultation is no more of a goal than owed.
    expect(
      known({
        payments: [
          { ...paid('gabriela', '2027-01-05', 5_000), kind: 'nutritionist' },
        ],
      }),
    ).toBe(false);
  });
});

describe('the opening month', () => {
  const opening = (rest: Partial<Parameters<typeof payStartsNextMonth>[0]>) =>
    payStartsNextMonth({
      month: january,
      today: day('2027-01-20'),
      dues: ofJanuary,
      paidBegins: [],
      ...rest,
    });

  it('pays its first salaries the month after', () => {
    expect(opening({})).toBe(true);
    // A week of its own, already paid, changes nothing.
    expect(opening({ paidBegins: [day('2027-01-18')] })).toBe(true);
  });

  it('is not one with pay from before, owed or paid', () => {
    expect(opening({ dues: [...december, ...ofJanuary] })).toBe(false);
    expect(opening({ paidBegins: [day('2026-12-01')] })).toBe(false);
    expect(opening({ paidBegins: [null] })).toBe(false);
  });

  it('says nothing once it is over, nor with no staff to pay', () => {
    expect(opening({ today: day('2027-02-01') })).toBe(false);
    expect(opening({ dues: [] })).toBe(false);
    // Weekly pay alone counts in the month but for its last week.
    expect(
      opening({ dues: [classes('emma', '2027-01-25', '2027-02-01')] }),
    ).toBe(false);
  });
});
