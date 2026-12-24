import { addMonths, formatMonth, monthName } from "../lib/bolivia-time";

type MonthTotal = { month: string; totalCentavos: number };

export type ReportMonth = {
  /** `YYYY-MM`, a Bolivia month. */
  month: string;
  incomeCentavos: number;
  expensesCentavos: number;
  netCentavos: number;
};

/** FIX-091 (W5 B): AW16 opens on «Este mes», the Bolivia month so far. */
export const defaultReportRange = (today: string) => ({
  from: `${today.slice(0, 7)}-01`,
  to: today,
});

/** Every Bolivia month from `from` to `to` (civil dates), empty ones too. */
export function reportMonths(from: string, to: string): string[] {
  const months: string[] = [];
  for (
    let month = from.slice(0, 7);
    month <= to.slice(0, 7);
    month = addMonths(month, 1)
  ) {
    months.push(month);
  }
  return months;
}

// Both reports key a month by its first day (`YYYY-MM-01`).
const byMonth = (totals: readonly MonthTotal[]) =>
  new Map(
    totals.map((total) => [total.month.slice(0, 7), total.totalCentavos]),
  );

export function monthTotals(
  months: readonly string[],
  income: readonly MonthTotal[],
  expenses: readonly MonthTotal[],
): ReportMonth[] {
  const incomeOf = byMonth(income);
  const expensesOf = byMonth(expenses);
  return months.map((month) => {
    const incomeCentavos = incomeOf.get(month) ?? 0;
    const expensesCentavos = expensesOf.get(month) ?? 0;
    return {
      month,
      incomeCentavos,
      expensesCentavos,
      netCentavos: incomeCentavos - expensesCentavos,
    };
  });
}

const capital = (words: string) =>
  `${words.charAt(0).toLocaleUpperCase("es")}${words.slice(1)}`;

/** «Noviembre», or «Noviembre de 2026» when the range crosses a year. */
export const monthTitle = (month: string, withYear = false): string =>
  capital(withYear ? formatMonth(month) : monthName(month));
