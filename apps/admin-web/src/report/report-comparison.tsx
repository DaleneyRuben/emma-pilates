import { QueryFailure } from "../components/page/query-failure";
import { formatBolivianos, formatSignedBolivianos } from "../lib/money";
import { PlainTable } from "./plain-table";
import { ReportBlock } from "./report-block";
import { monthTitle } from "./report-range";
import type { MonthComparison, MonthReport } from "./use-month-comparison";

type Concept = {
  name: string;
  amount: (report: MonthReport) => number;
  signed?: boolean;
  total?: boolean;
};

const concepts = (allBranches: boolean): Concept[] => [
  { name: "Planes vendidos", amount: (report) => report.income.byKind.plan },
  {
    name: "Evaluaciones",
    amount: (report) => report.income.byKind.evaluation,
  },
  {
    name: "Entró",
    amount: (report) => report.income.totalCentavos,
    total: true,
  },
  // A Salary Payment is studio-wide, so no single Branch carries it.
  ...(allBranches
    ? [
        {
          name: "Sueldos pagados",
          amount: (report: MonthReport) =>
            report.expenses.salaryPaymentsCentavos,
        },
      ]
    : []),
  {
    name: "Gastos del estudio",
    amount: (report) => report.expenses.expensesCentavos,
  },
  {
    name: "Salió",
    amount: (report) => report.expenses.totalCentavos,
    total: true,
  },
  {
    name: "Quedó",
    amount: (report) =>
      report.income.totalCentavos - report.expenses.totalCentavos,
    signed: true,
    total: true,
  },
];

export function ComparisonTable({
  comparison,
  allBranches,
}: {
  comparison: MonthComparison;
  allBranches: boolean;
}) {
  if (comparison.error !== null) {
    return (
      <QueryFailure
        error={comparison.error}
        what="la comparación con el mes anterior"
        onRetry={comparison.retry}
      />
    );
  }
  if (comparison.pair === undefined) return null;
  const reports = comparison.pair;
  // Two months without a payment or an Expense have nothing to compare.
  if (
    reports.every(
      ({ income, expenses }) =>
        income.totalCentavos === 0 && expenses.totalCentavos === 0,
    )
  ) {
    return null;
  }
  const figure = (concept: Concept, report: MonthReport) =>
    (concept.signed ? formatSignedBolivianos : formatBolivianos)(
      concept.amount(report),
    );
  const title = "Este mes y el anterior";
  return (
    <ReportBlock title={title}>
      <PlainTable
        label={title}
        first="Concepto"
        columns={reports.map((report) => monthTitle(report.month.month))}
        rows={concepts(allBranches).map((concept) => ({
          key: concept.name,
          name: concept.name,
          total: concept.total,
          figures: reports.map((report) => figure(concept, report)),
        }))}
      />
    </ReportBlock>
  );
}
