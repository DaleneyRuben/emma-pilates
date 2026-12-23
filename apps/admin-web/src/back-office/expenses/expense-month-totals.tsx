import { useQuery } from "@tanstack/react-query";
import { SummaryRow, SummaryRows } from "../../components/panel/summary-rows";
import { Button } from "../../components/ui/button";
import { RefreshCw } from "../../components/ui/icons";
import { InlineError } from "../../components/ui/inline-error";
import { TextLink } from "../../components/ui/text-link";
import { formatMonth } from "../../lib/bolivia-time";
import { formatBolivianos } from "../../lib/money";
import { expenseReportQueryOptions } from "../../report/report-queries";
import { monthRange } from "./expense-queries";

const monthName = (month: string) => {
  const name = formatMonth(month).split(" ")[0] ?? "";
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}`;
};

/**
 * FIX-091 (W11 B): the month's standing Expenses totalled per category,
 * beside the table, read from AW16's expense report for the Branch (an
 * eliminated Expense counts for nothing). Its link swaps the table for the
 * month's eliminated Expenses and back.
 */
export function ExpenseMonthTotals({
  branchId,
  month,
  showingEliminated,
  onShowEliminated,
}: {
  branchId: string;
  month: string;
  showingEliminated: boolean;
  onShowEliminated: (show: boolean) => void;
}) {
  const report = useQuery(
    expenseReportQueryOptions(monthRange(month), branchId),
  );

  return (
    <section
      aria-label={`Total de ${formatMonth(month)}`}
      className="flex flex-col gap-2 rounded-tarjeta border border-borde bg-superficie p-4 text-texto"
    >
      <h2 className="tipo-etiqueta">{monthName(month)}</h2>
      {report.isPending ? (
        <div role="status" className="flex flex-col gap-2">
          <span className="tipo-compacto">Sumando el mes…</span>
          <span
            aria-hidden="true"
            className="h-[30px] w-3/5 animate-pulse rounded-[8px] bg-suave"
          />
        </div>
      ) : report.isError ? (
        <>
          <InlineError>No pudimos cargar el total del mes.</InlineError>
          <Button
            variant="neutral"
            size="sm"
            className="self-start"
            onClick={() => void report.refetch()}
          >
            <RefreshCw size={16} aria-hidden="true" />
            Reintentar
          </Button>
        </>
      ) : (
        <>
          <p className="tipo-cifra-grande whitespace-nowrap">
            {formatBolivianos(report.data.expensesCentavos)}
          </p>
          {report.data.byCategory.length === 0 ? (
            <p className="tipo-secundario">Sin gastos este mes.</p>
          ) : (
            <SummaryRows>
              {report.data.byCategory.map((line) => (
                <SummaryRow
                  key={line.expenseCategoryId}
                  label={line.expenseCategoryName}
                  figure
                  wideLabel
                >
                  <span className="whitespace-nowrap">
                    {formatBolivianos(line.totalCentavos)}
                  </span>
                </SummaryRow>
              ))}
            </SummaryRows>
          )}
        </>
      )}
      <TextLink
        className="-mb-2.5 self-start"
        onClick={() => onShowEliminated(!showingEliminated)}
      >
        {showingEliminated ? "Volver a los gastos" : "Ver gastos borrados"}
      </TextLink>
    </section>
  );
}
