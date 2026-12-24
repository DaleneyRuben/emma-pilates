import type { ExpenseReportDto } from "@pilates/api-contracts";
import { formatBolivianos, formatSignedBolivianos } from "../lib/money";
import { PlainTable } from "./plain-table";
import { ReportBlock } from "./report-block";
import { monthTitle, type ReportMonth } from "./report-range";

/**
 * AW16's breakdown by Expense Category. «Sueldos» is its own row, and only
 * in «Todas las sucursales» (follow-up 51, BKO-001 Q3): a Salary Payment is
 * studio-wide, so no single Branch carries it.
 */
export function CategoryTable({
  expenses,
  allBranches,
}: {
  expenses: ExpenseReportDto;
  allBranches: boolean;
}) {
  if (expenses.totalCentavos === 0) return null;
  const title = "En qué se gastó";
  return (
    <ReportBlock title={title}>
      <PlainTable
        label={title}
        first="Gasto"
        columns={["Pagado"]}
        rows={[
          ...(allBranches && expenses.salaryPaymentsCentavos > 0
            ? [
                {
                  key: "nomina",
                  name: "Sueldos",
                  figures: [formatBolivianos(expenses.salaryPaymentsCentavos)],
                },
              ]
            : []),
          ...expenses.byCategory.map((category) => ({
            key: category.expenseCategoryId,
            name: category.expenseCategoryName,
            figures: [formatBolivianos(category.totalCentavos)],
          })),
          {
            key: "total",
            name: "Total",
            total: true,
            figures: [formatBolivianos(expenses.totalCentavos)],
          },
        ]}
      />
    </ReportBlock>
  );
}

/** The chart's exact figures, one row per Bolivia month of the range. */
export function MonthTable({ months }: { months: readonly ReportMonth[] }) {
  const withYear =
    new Set(months.map(({ month }) => month.slice(0, 4))).size > 1;
  const sum = (pick: (month: ReportMonth) => number) =>
    months.reduce((total, month) => total + pick(month), 0);
  const figures = (income: number, expenses: number, net: number) => [
    formatBolivianos(income),
    formatBolivianos(expenses),
    formatSignedBolivianos(net),
  ];
  return (
    <PlainTable
      label="Mes por mes"
      first="Mes"
      columns={["Entró", "Salió", "Quedó"]}
      width="150px"
      rows={[
        ...months.map((month) => ({
          key: month.month,
          name: monthTitle(month.month, withYear),
          figures: figures(
            month.incomeCentavos,
            month.expensesCentavos,
            month.netCentavos,
          ),
        })),
        {
          key: "total",
          name: "Total",
          total: true,
          figures: figures(
            sum((month) => month.incomeCentavos),
            sum((month) => month.expensesCentavos),
            sum((month) => month.netCentavos),
          ),
        },
      ]}
    />
  );
}
