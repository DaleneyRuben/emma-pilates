import { costLines } from './cost-lines';

describe('the costs of a month, line by line', () => {
  it('puts what is paid beside what is left to pay, what is left first', () => {
    expect(
      costLines({
        expenses: [
          { categoryName: 'Luz', amountCentavos: 35_000 },
          { categoryName: 'Luz', amountCentavos: 8_000 },
          { categoryName: 'Limpieza', amountCentavos: 12_050 },
        ],
        pending: [
          { categoryName: 'Internet', amountCentavos: 25_000 },
          { categoryName: 'Alquiler', amountCentavos: 650_000 },
        ],
        payments: [
          { role: 'TRAINER', amountCentavos: 97_500 },
          { role: 'COORDINATOR', amountCentavos: 1_000 },
          { role: 'ADMINISTRATOR', amountCentavos: 2_000 },
        ],
        expected: {
          salariesCentavos: 900_000,
          trainersCentavos: 474_500,
          nutritionistCentavos: 45_000,
        },
      }),
    ).toEqual([
      {
        kind: 'expense',
        name: 'Alquiler',
        paidCentavos: 0,
        pendingCentavos: 650_000,
      },
      {
        kind: 'expense',
        name: 'Internet',
        paidCentavos: 0,
        pendingCentavos: 25_000,
      },
      {
        kind: 'expense',
        name: 'Luz',
        paidCentavos: 43_000,
        pendingCentavos: 0,
      },
      {
        kind: 'expense',
        name: 'Limpieza',
        paidCentavos: 12_050,
        pendingCentavos: 0,
      },
      {
        kind: 'salaries',
        name: null,
        paidCentavos: 3_000,
        pendingCentavos: 900_000,
      },
      {
        kind: 'trainers',
        name: null,
        paidCentavos: 97_500,
        pendingCentavos: 474_500,
      },
      {
        kind: 'nutritionist',
        name: null,
        paidCentavos: 0,
        pendingCentavos: 45_000,
      },
    ]);
  });

  it('leaves out a line with nothing in it', () => {
    expect(
      costLines({
        expenses: [],
        pending: [],
        payments: [],
        expected: {
          salariesCentavos: 1,
          trainersCentavos: 0,
          nutritionistCentavos: 0,
        },
      }),
    ).toHaveLength(1);
  });
});
