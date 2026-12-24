import type { ExpenseReportDto, IncomeReportDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import {
  changeLine,
  comparedMonths,
  isOneMonth,
  type ComparedMonth,
} from "./report-period";
import {
  expenseReportQueryOptions,
  incomeReportQueryOptions,
} from "./report-queries";
import type { ReportRange } from "./report-search";

export type MonthReport = {
  month: ComparedMonth;
  income: IncomeReportDto;
  expenses: ExpenseReportDto;
};

function useMonthReport(
  month: ComparedMonth,
  branchId: string | undefined,
  enabled: boolean,
) {
  const income = useQuery({
    ...incomeReportQueryOptions(month, branchId),
    enabled,
  });
  const expenses = useQuery({
    ...expenseReportQueryOptions(month, branchId),
    enabled,
  });
  return { income, expenses };
}

/**
 * FIX-091 (W5 B): the month against the month before, read from the same two
 * reports as the page (this month's request is the page's own). Part of a
 * month or several months compare with nothing (R13).
 */
export function useMonthComparison(
  range: ReportRange,
  today: string,
  branchId: string | undefined,
  enabled: boolean,
) {
  const months = comparedMonths(range.to);
  const compares = isOneMonth(range, today);
  const reads = enabled && compares;
  const current = useMonthReport(months.current, branchId, reads);
  const previous = useMonthReport(months.previous, branchId, reads);
  const queries = [
    current.income,
    current.expenses,
    previous.income,
    previous.expenses,
  ];
  const failed = compares ? queries.find((query) => query.isError) : undefined;
  // The page's own reads can fill these also when nothing is compared.
  const pair =
    !compares ||
    current.income.data === undefined ||
    current.expenses.data === undefined ||
    previous.income.data === undefined ||
    previous.expenses.data === undefined
      ? undefined
      : ([
          {
            month: months.current,
            income: current.income.data,
            expenses: current.expenses.data,
          },
          {
            month: months.previous,
            income: previous.income.data,
            expenses: previous.expenses.data,
          },
        ] as const);
  const change =
    pair === undefined
      ? null
      : changeLine(
          pair[0].income.totalCentavos,
          pair[1].income.totalCentavos,
          months.previous.month,
        );
  return {
    pair,
    change,
    error: failed?.error ?? null,
    retry: () => queries.forEach((query) => void query.refetch()),
  };
}

export type MonthComparison = ReturnType<typeof useMonthComparison>;
