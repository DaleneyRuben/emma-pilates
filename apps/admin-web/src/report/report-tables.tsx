import type { ExpenseReportDto } from "@pilates/api-contracts";
import type { ReactNode } from "react";
import { FigureTable } from "../components/table/figure-table";
import { EmptyCard } from "../components/ui/empty-card";
import { RowGlyph } from "../components/ui/icon-disc";
import { Banknote, CalendarDays, ChartColumn } from "../components/ui/icons";
import { formatMonth } from "../lib/bolivia-time";
import { formatBolivianos, formatSignedBolivianos } from "../lib/money";
import type { ReportMonth } from "./report-range";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-3">
      <h2 className="tipo-titulo-bloque text-texto">{title}</h2>
      {children}
    </section>
  );
}

const payrollNote = "Pagados en estas fechas";

const Payroll = () => (
  <span className="flex flex-col">
    <span className="tipo-compacto-500">Sueldos</span>
    <span className="tipo-secundario">{payrollNote}</span>
  </span>
);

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
  const categories = [
    ...(allBranches
      ? [
          {
            key: "nomina",
            name: "Sueldos",
            cell: <Payroll />,
            note: payrollNote,
            centavos: expenses.salaryPaymentsCentavos,
          },
        ]
      : []),
    ...expenses.byCategory.map((category) => ({
      key: category.expenseCategoryId,
      name: category.expenseCategoryName,
      cell: category.expenseCategoryName,
      note: undefined,
      centavos: category.totalCentavos,
    })),
  ];
  const total = formatBolivianos(expenses.totalCentavos);
  return (
    <Section title="Gastos por categoría">
      {expenses.totalCentavos === 0 ? (
        <EmptyCard size="small">Sin gastos en este rango.</EmptyCard>
      ) : (
        <FigureTable
          label="Gastos por categoría"
          columns={[
            { label: "Categoría", text: true },
            { label: "Monto total", width: "140px" },
          ]}
          rows={[
            ...categories.map((category) => ({
              key: category.key,
              cells: [category.cell, formatBolivianos(category.centavos)],
              card: {
                avatar: <RowGlyph icon={Banknote} />,
                title: category.name,
                lines: category.note === undefined ? [] : [category.note],
                amount: formatBolivianos(category.centavos),
              },
            })),
            {
              key: "total",
              total: true,
              cells: ["Total de gastos", total],
              card: {
                avatar: <RowGlyph icon={ChartColumn} />,
                title: "Total de gastos",
                amount: total,
              },
            },
          ]}
        />
      )}
    </Section>
  );
}

/** The chart's exact figures, one row per Bolivia month of the range. */
export function MonthTable({ months }: { months: readonly ReportMonth[] }) {
  const sum = (pick: (month: ReportMonth) => number) =>
    months.reduce((total, month) => total + pick(month), 0);
  const rows = [
    ...months.map((month) => ({
      key: month.month,
      name: formatMonth(month.month),
      total: false,
      income: month.incomeCentavos,
      expenses: month.expensesCentavos,
      net: month.netCentavos,
    })),
    {
      key: "total",
      name: "Total del rango",
      total: true,
      income: sum((month) => month.incomeCentavos),
      expenses: sum((month) => month.expensesCentavos),
      net: sum((month) => month.netCentavos),
    },
  ];
  return (
    <Section title="Totales por mes">
      <FigureTable
        label="Totales por mes"
        columns={[
          { label: "Mes", text: true },
          { label: "Ingresos" },
          { label: "Gastos" },
          { label: "Neto" },
        ]}
        rows={rows.map((row) => {
          const income = formatBolivianos(row.income);
          const expenses = formatBolivianos(row.expenses);
          const net = formatSignedBolivianos(row.net);
          return {
            key: row.key,
            total: row.total,
            cells: [
              <span key="name" className="whitespace-nowrap">
                {row.name}
              </span>,
              income,
              expenses,
              row.total ? (
                net
              ) : (
                <span key="net" className="tipo-compacto-500 whitespace-nowrap">
                  {net}
                </span>
              ),
            ],
            card: {
              avatar: (
                <RowGlyph icon={row.total ? ChartColumn : CalendarDays} />
              ),
              title: <span className="whitespace-nowrap">{row.name}</span>,
              lines: [`Ingresos ${income} · gastos ${expenses}`],
              amount: net,
            },
          };
        })}
      />
    </Section>
  );
}
