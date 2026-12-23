import { QueryFailure } from "../components/page/query-failure";
import { FigureTable } from "../components/table/figure-table";
import { RowGlyph } from "../components/ui/icon-disc";
import { Banknote, ChartColumn } from "../components/ui/icons";
import { formatMonth, monthName } from "../lib/bolivia-time";
import { formatBolivianos, formatSignedBolivianos } from "../lib/money";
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
  const figure = (concept: Concept, report: MonthReport) =>
    (concept.signed ? formatSignedBolivianos : formatBolivianos)(
      concept.amount(report),
    );
  return (
    <section className="flex flex-col gap-3">
      <h2 className="tipo-titulo-bloque text-texto">Mes contra mes</h2>
      <FigureTable
        label="Mes contra mes"
        columns={[
          { label: "Concepto", text: true },
          ...reports.map((report) => ({
            label: formatMonth(report.month.month),
            width: "200px",
          })),
        ]}
        rows={concepts(allBranches).map((concept) => ({
          key: concept.name,
          total: concept.total,
          cells: [
            concept.name,
            ...reports.map((report) => figure(concept, report)),
          ],
          card: {
            avatar: <RowGlyph icon={concept.total ? ChartColumn : Banknote} />,
            title: concept.name,
            lines: [
              reports
                .map(
                  (report) =>
                    `${monthName(report.month.month)} ${figure(concept, report)}`,
                )
                .join(" · "),
            ],
          },
        }))}
      />
    </section>
  );
}
