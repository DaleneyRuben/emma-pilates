import type { MonthResultDto } from "@pilates/api-contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MonthStepper } from "../components/table/month-stepper";
import { LoadingTiles } from "../components/page/loading-tiles";
import { QueryFailure } from "../components/page/query-failure";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/ui/empty-state";
import { StatTile } from "../components/ui/stat-tile";
import { InlineError } from "../components/ui/inline-error";
import { FigureTable } from "../components/table/figure-table";
import { RowGlyph } from "../components/ui/icon-disc";
import { ChartColumn, FileText } from "../components/ui/icons";
import { boliviaMonth } from "../lib/bolivia-time";
import { formatBolivianos, formatSignedBolivianos } from "../lib/money";
import {
  monthResultQueryOptions,
  seedOpeningBudgetRequest,
} from "./finance-queries";

function BudgetTable({ result }: { result: MonthResultDto }) {
  const lines = [
    ...result.lines.map((line) => ({
      name: line.name,
      total: false,
      budget: formatBolivianos(line.budgetCentavos),
      spent: formatBolivianos(line.actualCentavos),
    })),
    {
      name: `Imprevistos (${result.contingencyPercent} %)`,
      total: false,
      budget: formatBolivianos(result.contingencyCentavos),
      spent: "—",
    },
    {
      name: "Total",
      total: true,
      budget: formatBolivianos(result.budgetTotalCentavos),
      spent: formatBolivianos(
        result.lines.reduce((total, line) => total + line.actualCentavos, 0),
      ),
    },
  ];
  return (
    <section className="flex flex-col gap-3">
      <h2 className="tipo-titulo-bloque text-texto">
        Presupuesto frente a lo gastado
      </h2>
      <FigureTable
        label="Presupuesto frente a lo gastado"
        columns={[
          { label: "Línea", text: true },
          { label: "Presupuesto", width: "160px" },
          { label: "Gastado", width: "160px" },
        ]}
        rows={lines.map((line) => ({
          key: line.name,
          total: line.total,
          cells: [line.name, line.budget, line.spent],
          card: {
            avatar: <RowGlyph icon={line.total ? ChartColumn : FileText} />,
            title: line.name,
            lines: [`Presupuesto ${line.budget} · gastado ${line.spent}`],
          },
        }))}
      />
    </section>
  );
}

function EmptyBudget({ month }: { month: string }) {
  const queryClient = useQueryClient();
  const seed = useMutation({
    mutationFn: seedOpeningBudgetRequest,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: monthResultQueryOptions(month).queryKey,
      }),
  });
  return (
    <EmptyState
      title="Aún no hay presupuesto."
      action={
        <div className="flex flex-col items-center gap-2 max-md:items-stretch">
          <Button busy={seed.isPending} onClick={() => seed.mutate()}>
            Cargar presupuesto de apertura
          </Button>
          {seed.isError ? (
            <InlineError>No pudimos cargar el presupuesto.</InlineError>
          ) : null}
        </div>
      }
    />
  );
}

// Follow-up 201: one Bolivia month. Cash income, the tax, the budget against
// what was spent, the Nutritionist's cost, the result, and the break-even.
export function FinancePanel({
  month,
  onMonthChange,
}: {
  month: string;
  onMonthChange: (month: string) => void;
}) {
  const query = useQuery(monthResultQueryOptions(month));
  const result = query.data;

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <MonthStepper
        month={month}
        latest={boliviaMonth()}
        onChange={onMonthChange}
      />
      {query.isError ? (
        <QueryFailure
          error={query.error}
          what="las finanzas"
          onRetry={() => void query.refetch()}
        />
      ) : result === undefined ? (
        <LoadingTiles count={4}>Cargando las finanzas…</LoadingTiles>
      ) : (
        <>
          <div className="grid gap-2.5 md:grid-cols-2 md:gap-4 min-[1280px]:grid-cols-4">
            <StatTile
              bigLabel
              size="large"
              tone="destacado"
              label="Ingresos en caja"
              figure={formatBolivianos(result.cashIncomeCentavos)}
              line="Pagos confirmados en el mes"
            />
            <StatTile
              bigLabel
              size="large"
              label="Impuesto"
              figure={formatBolivianos(result.taxCentavos)}
              line={`${result.taxRatePercent} % de los ingresos en caja`}
            />
            <StatTile
              bigLabel
              size="large"
              label="Resultado"
              figure={formatSignedBolivianos(result.resultCentavos)}
              line="Ingresos en caja menos impuesto, gastos, sueldos y nutricionista"
            />
            {/* Finding 107 (h): without a budget the break-even is only the
                Nutritionist's cost, a number that would pass for a real one. */}
            <StatTile
              bigLabel
              size="large"
              label="Punto de equilibrio"
              figure={
                result.lines.length === 0
                  ? "—"
                  : formatBolivianos(result.breakEvenCentavos)
              }
              line={
                result.lines.length === 0
                  ? "Carga tu presupuesto para calcularlo"
                  : "Ingreso en caja que cubre el presupuesto y la nutricionista"
              }
            />
          </div>
          <div className="flex flex-col gap-0.5 rounded-tarjeta border border-borde bg-superficie px-[18px] py-3 tipo-compacto text-texto tabular">
            <p>
              {`Costo de la nutricionista ${formatBolivianos(result.nutritionistCostCentavos)}`}
            </p>
            {/* H10: the month's Salary Payments are a cost of their own. */}
            <p>
              {`Sueldos pagados ${formatBolivianos(result.salariesCentavos ?? 0)}`}
            </p>
          </div>
          {result.lines.length === 0 ? (
            <EmptyBudget month={month} />
          ) : (
            <BudgetTable result={result} />
          )}
        </>
      )}
    </div>
  );
}
