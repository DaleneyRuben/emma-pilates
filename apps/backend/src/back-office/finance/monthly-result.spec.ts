import {
  breakEvenCentavos,
  breakEvenProgress,
  monthlyResult,
} from './monthly-result';

const budgetLines = [
  { name: 'Alquiler', monthlyCentavos: 850_000 },
  { name: 'Coordinadora', monthlyCentavos: 350_000 },
  { name: 'Recepción', monthlyCentavos: 340_000 },
  { name: 'Luz, agua e internet', monthlyCentavos: 60_000 },
  { name: 'Software', monthlyCentavos: 15_000 },
  { name: 'Limpieza', monthlyCentavos: 80_000 },
  { name: 'Contador', monthlyCentavos: 80_000 },
  { name: 'Mantenimiento', monthlyCentavos: 10_000 },
  { name: 'Anuncios', monthlyCentavos: 100_000 },
  { name: 'Insumos', monthlyCentavos: 40_000 },
];

describe('the monthly result', () => {
  it("works the owner's break-even out to about Bs 36,270", () => {
    // Diagnosis check: 143 classes at Bs 65 (Bs 9,295), fixed costs Bs 21,175,
    // tax 16 %. (21,175 + 9,295) / 0.84 ≈ 36,270.
    expect(
      breakEvenCentavos({
        costsCentavos: 2_117_500 + 929_500,
        taxRatePercent: 16,
      }),
    ).toBe(3_627_381);
  });

  it('charges tax on cash income and keeps the budget next to the actual', () => {
    const result = monthlyResult({
      cashIncomeCentavos: 4_000_000,
      taxRatePercent: 16,
      budgetLines,
      contingencyPercent: 10,
      actualByLineCentavos: { Alquiler: 850_000 },
      costsCentavos: 865_000,
    });

    expect(result.taxCentavos).toBe(640_000);
    expect(result.budgetSubtotalCentavos).toBe(1_925_000);
    expect(result.contingencyCentavos).toBe(192_500);
    expect(result.budgetTotalCentavos).toBe(2_117_500);
    expect(result.taxRatePercent).toBe(16);
    expect(result.resultCentavos).toBe(4_000_000 - 640_000 - 865_000);
  });
});

describe('the result and the goal of one month', () => {
  const costsCentavos = 152_550 + 2_094_500;
  const resultOf = (cashIncomeCentavos: number) =>
    monthlyResult({
      cashIncomeCentavos,
      taxRatePercent: 16,
      budgetLines: [],
      contingencyPercent: 10,
      actualByLineCentavos: {},
      costsCentavos,
    }).resultCentavos;

  it('count the same costs, also the ones still to pay', () => {
    // The approved drawing's figures.
    expect(breakEvenCentavos({ costsCentavos, taxRatePercent: 16 })).toBe(
      2_675_060,
    );
    expect(resultOf(1_842_600)).toBe(-699_266);
    expect(resultOf(2_812_000)).toBe(115_030);
    expect(resultOf(2_675_060)).toBeGreaterThanOrEqual(0);
  });
});

describe('the progress to the break-even', () => {
  const plan = { listPriceCentavos: 59_000, founderPriceCentavos: 50_200 };

  it('says what is missing, also in 8-class Plans at both prices', () => {
    expect(
      breakEvenProgress({
        breakEvenCentavos: 3_627_381,
        cashIncomeCentavos: 1_842_600,
        plan,
      }),
    ).toEqual({ missingCentavos: 1_784_781, listPlans: 31, founderPlans: 36 });
  });

  it('is missing nothing once the income reaches it, or passes it', () => {
    for (const cashIncomeCentavos of [3_627_381, 4_000_000]) {
      expect(
        breakEvenProgress({
          breakEvenCentavos: 3_627_381,
          cashIncomeCentavos,
          plan,
        }),
      ).toEqual({ missingCentavos: 0, listPlans: 0, founderPlans: 0 });
    }
  });

  it('says no founder Plans when the discount makes them free', () => {
    expect(
      breakEvenProgress({
        breakEvenCentavos: 100_000,
        cashIncomeCentavos: 0,
        plan: { ...plan, founderPriceCentavos: 0 },
      }),
    ).toEqual({ missingCentavos: 100_000, listPlans: 2 });
  });

  it('leaves the Plans out when the studio sells none of 8 classes', () => {
    expect(
      breakEvenProgress({
        breakEvenCentavos: 100_000,
        cashIncomeCentavos: 0,
        plan: null,
      }),
    ).toEqual({ missingCentavos: 100_000 });
  });
});
