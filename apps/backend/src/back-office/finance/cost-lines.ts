// «Costos de noviembre» and «Cómo se calcula» (owner, 2026-12-23): each cost
// of the month, what is paid beside what is left to pay. Money is centavos.

export type CostLineKind = 'expense' | 'salaries' | 'trainers' | 'nutritionist';
export type CostLine = {
  kind: CostLineKind;
  /** The Expense Category; null for what the staff is paid. */
  name: string | null;
  paidCentavos: number;
  pendingCentavos: number;
};
type Amount = { categoryName: string; amountCentavos: number };

const kindOf = (role: string): CostLineKind => {
  if (role === 'TRAINER') return 'trainers';
  return role === 'NUTRITIONIST' ? 'nutritionist' : 'salaries';
};

export const costLines = (month: {
  expenses: Amount[];
  /** Repeated expenses still to pay. */
  pending: Amount[];
  payments: { role: string; amountCentavos: number }[];
  expected: {
    salariesCentavos: number;
    trainersCentavos: number;
    nutritionistCentavos: number;
  };
}): CostLine[] => {
  const byCategory = new Map<string, CostLine>();
  const lineOf = (name: string): CostLine => {
    const line = byCategory.get(name) ?? {
      kind: 'expense' as const,
      name,
      paidCentavos: 0,
      pendingCentavos: 0,
    };
    byCategory.set(name, line);
    return line;
  };
  for (const { categoryName, amountCentavos } of month.expenses) {
    lineOf(categoryName).paidCentavos += amountCentavos;
  }
  for (const { categoryName, amountCentavos } of month.pending) {
    lineOf(categoryName).pendingCentavos += amountCentavos;
  }
  const staffLine = (
    kind: CostLineKind,
    pendingCentavos: number,
  ): CostLine => ({
    kind,
    name: null,
    paidCentavos: month.payments
      .filter((payment) => kindOf(payment.role) === kind)
      .reduce((total, payment) => total + payment.amountCentavos, 0),
    pendingCentavos,
  });
  return [
    ...[...byCategory.values()].sort(
      (one, other) =>
        other.pendingCentavos - one.pendingCentavos ||
        other.paidCentavos - one.paidCentavos,
    ),
    staffLine('salaries', month.expected.salariesCentavos),
    staffLine('trainers', month.expected.trainersCentavos),
    staffLine('nutritionist', month.expected.nutritionistCentavos),
  ].filter((line) => line.paidCentavos > 0 || line.pendingCentavos > 0);
};
