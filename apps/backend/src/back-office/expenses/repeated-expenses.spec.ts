import {
  monthsToOffer,
  pendingRepeated,
  type RepeatedExpense,
} from './repeated-expenses';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
const october = day('2026-10-01');
const november = day('2026-11-01');
const december = day('2026-12-01');
const january = day('2027-01-01');

const pays = (month: Date, amountCentavos: number, voided = false) => ({
  month,
  amountCentavos,
  voided,
  expenseCategoryId: 'rent',
  expenseCategoryName: 'Alquiler',
  detail: 'Local de Achumani',
});
// Payments come latest first, as they are read.
const repeated = (
  payments: ReturnType<typeof pays>[],
  endedFrom: Date | null = null,
): RepeatedExpense => ({ id: 'one', branchId: 'centro', endedFrom, payments });
const amountIn = (expense: RepeatedExpense, month: Date) =>
  pendingRepeated(expense, month)?.expectedCentavos ?? null;

describe('a repeated expense still to pay in a month', () => {
  it('is what the month before it cost, with its category and detail', () => {
    expect(
      pendingRepeated(
        repeated([pays(november, 850_000), pays(october, 800_000)]),
        december,
      ),
    ).toEqual({
      recurringExpenseId: 'one',
      branchId: 'centro',
      month: december,
      expectedCentavos: 850_000,
      previousMonth: november,
      expenseCategoryId: 'rent',
      expenseCategoryName: 'Alquiler',
      detail: 'Local de Achumani',
    });
  });

  it('is nothing once the month has its payment, nor before the first one', () => {
    const expense = repeated([pays(november, 850_000)]);
    expect(pendingRepeated(expense, november)).toBeNull();
    expect(pendingRepeated(expense, october)).toBeNull();
  });

  it('adds up a month paid in parts', () => {
    expect(
      amountIn(
        repeated([pays(november, 100_000), pays(november, 850_000)]),
        december,
      ),
    ).toBe(950_000);
  });

  it('comes back when its payment is voided, at the amount of the one left', () => {
    const expense = repeated([
      pays(november, 850_000, true),
      pays(october, 800_000),
    ]);
    expect(amountIn(expense, november)).toBe(800_000);
    expect(amountIn(expense, december)).toBe(800_000);
  });

  it('comes back when the only one is voided: voiding is not unmarking', () => {
    const expense = repeated([
      pays(november, 850_000, true),
      pays(november, 900_000, true),
    ]);
    expect(pendingRepeated(expense, november)).toMatchObject({
      expectedCentavos: 850_000,
      previousMonth: null,
    });
    expect(amountIn(expense, october)).toBeNull();
  });

  it('is nothing from the month it was unmarked, and still is before it', () => {
    const expense = repeated([pays(october, 800_000)], december);
    expect(amountIn(expense, november)).toBe(800_000);
    expect(amountIn(expense, december)).toBeNull();
    expect(amountIn(expense, january)).toBeNull();
  });
});

describe('the months a new expense could be paying', () => {
  const offered = (expense: RepeatedExpense, today: string) =>
    monthsToOffer(expense, day(today)).map((offer) => offer.month);

  it('are the ones still to pay up to this month', () => {
    const expense = repeated([pays(october, 1)]);
    expect(offered(expense, '2026-11-27')).toEqual([november]);
    expect(offered(expense, '2026-12-10')).toEqual([november, december]);
  });

  it('are also the next one in the last three days of the month', () => {
    const expense = repeated([pays(november, 1)]);
    expect(offered(expense, '2026-12-28')).toEqual([december]);
    expect(offered(expense, '2026-12-29')).toEqual([december, january]);
    const paid = repeated([pays(december, 1)]);
    expect(offered(paid, '2026-12-30')).toEqual([january]);
    expect(offered(paid, '2026-12-10')).toEqual([]);
  });

  it('are none once it does not repeat', () => {
    expect(
      offered(repeated([pays(november, 1)], december), '2026-12-30'),
    ).toEqual([]);
  });
});
