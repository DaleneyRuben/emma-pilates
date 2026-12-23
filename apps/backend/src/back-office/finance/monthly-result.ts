// BKO-005 / decisions section 11. Money is centavos. Tax is a percent of cash
// income. The break-even is the cash income that covers the month's costs and
// the tax on that income: costs / (1 - rate). The costs are month-costs.ts'.
// The Simulador works its what-if out with the same formula
// (packages/studio-economics), and break-even-agreement.spec.ts keeps the two
// equal.

export type BudgetLine = { name: string; monthlyCentavos: number };

export const breakEvenCentavos = (input: {
  costsCentavos: number;
  taxRatePercent: number;
}): number =>
  Math.round(input.costsCentavos / (1 - input.taxRatePercent / 100));

export type EightClassPlan = {
  listPriceCentavos: number;
  founderPriceCentavos: number;
};

// What the month still has to collect, and how many 8-class Plans that is at
// each price. Whole Plans, rounded up: the last one is what reaches the goal.
export const breakEvenProgress = (input: {
  breakEvenCentavos: number;
  cashIncomeCentavos: number;
  plan: EightClassPlan | null;
}): { missingCentavos: number; listPlans?: number; founderPlans?: number } => {
  const missingCentavos = Math.max(
    0,
    input.breakEvenCentavos - input.cashIncomeCentavos,
  );
  if (input.plan === null) return { missingCentavos };
  return {
    missingCentavos,
    listPlans: Math.ceil(missingCentavos / input.plan.listPriceCentavos),
    // A discount of 100 % leaves no price to divide by.
    ...(input.plan.founderPriceCentavos > 0
      ? {
          founderPlans: Math.ceil(
            missingCentavos / input.plan.founderPriceCentavos,
          ),
        }
      : {}),
  };
};

export const monthlyResult = (input: {
  cashIncomeCentavos: number;
  taxRatePercent: number;
  budgetLines: BudgetLine[];
  contingencyPercent: number;
  actualByLineCentavos: Record<string, number>;
  nutritionistCostCentavos: number;
  /** The month's Salary Payments, by the budget line each one pays. */
  salaries?: { byLineCentavos: Record<string, number>; totalCentavos: number };
}) => {
  const salaries = input.salaries ?? { byLineCentavos: {}, totalCentavos: 0 };
  const budgetSubtotalCentavos = input.budgetLines.reduce(
    (total, line) => total + line.monthlyCentavos,
    0,
  );
  const contingencyCentavos = Math.round(
    (budgetSubtotalCentavos * input.contingencyPercent) / 100,
  );
  const taxCentavos = Math.round(
    (input.cashIncomeCentavos * input.taxRatePercent) / 100,
  );
  const actualCentavos = Object.values(input.actualByLineCentavos).reduce(
    (total, amount) => total + amount,
    0,
  );
  const budgetTotalCentavos = budgetSubtotalCentavos + contingencyCentavos;
  return {
    taxRatePercent: input.taxRatePercent,
    taxCentavos,
    budgetSubtotalCentavos,
    contingencyCentavos,
    budgetTotalCentavos,
    lines: input.budgetLines.map((line) => ({
      name: line.name,
      budgetCentavos: line.monthlyCentavos,
      actualCentavos:
        (input.actualByLineCentavos[line.name] ?? 0) +
        (salaries.byLineCentavos[line.name] ?? 0),
    })),
    salariesCentavos: salaries.totalCentavos,
    resultCentavos:
      input.cashIncomeCentavos -
      taxCentavos -
      actualCentavos -
      salaries.totalCentavos -
      input.nutritionistCostCentavos,
  };
};
