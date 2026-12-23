import type { MonthCostsDto, MonthResultDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { MonthStepper } from "../components/table/month-stepper";
import { LoadingTiles } from "../components/page/loading-tiles";
import { QueryFailure } from "../components/page/query-failure";
import { StatTile } from "../components/ui/stat-tile";
import { TextLink } from "../components/ui/text-link";
import { FigureTable } from "../components/table/figure-table";
import { RowGlyph } from "../components/ui/icon-disc";
import { ChartColumn, FileText } from "../components/ui/icons";
import { boliviaMonth, monthName } from "../lib/bolivia-time";
import { formatBolivianos, formatSignedBolivianos } from "../lib/money";
import { BreakEvenPanel } from "./break-even-panel";
import { costName } from "./cost-names";
import { monthResultQueryOptions } from "./finance-queries";

const paidLine = (paid: string, pending: string | null) =>
  `Pagado ${paid}${pending === null ? "" : ` · por pagar ${pending}`}`;

function CostsTable({ title, costs }: { title: string; costs: MonthCostsDto }) {
  const rows = [
    ...(costs.lines ?? []).map((line) => ({
      name: costName(line, costs.salaryMonths),
      total: false,
      paid: formatBolivianos(line.paidCentavos),
      pending:
        line.pendingCentavos === 0
          ? null
          : formatBolivianos(line.pendingCentavos),
    })),
    {
      name: "Total",
      total: true,
      paid: formatBolivianos(costs.registeredCentavos),
      pending: formatBolivianos(costs.expectedCentavos),
    },
  ];
  return (
    <FigureTable
      label={title}
      columns={[
        { label: "Costo", text: true },
        { label: "Pagado", width: "160px" },
        { label: "Por pagar", width: "160px" },
      ]}
      rows={rows.map((row, index) => ({
        key: `${index}:${row.name}`,
        total: row.total,
        cells: [row.name, row.paid, row.pending ?? "—"],
        card: {
          avatar: <RowGlyph icon={row.total ? ChartColumn : FileText} />,
          title: row.name,
          lines: [paidLine(row.paid, row.pending)],
        },
      }))}
    />
  );
}

/** Each cost of the month, paid and to pay, and how they make the goal. */
function MonthCosts({
  result,
  costs,
}: {
  result: MonthResultDto;
  costs: MonthCostsDto;
}) {
  const [explaining, setExplaining] = useState(false);
  const title = `Costos de ${monthName(result.month.slice(0, 7))}`;
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="tipo-titulo-bloque text-texto">{title}</h2>
        <TextLink className="-my-2" onClick={() => setExplaining(true)}>
          Ver cómo se calcula
        </TextLink>
      </div>
      <CostsTable title={title} costs={costs} />
      <BreakEvenPanel
        result={result}
        open={explaining}
        onClose={() => setExplaining(false)}
      />
    </section>
  );
}

function GoalTile({ result }: { result: MonthResultDto }) {
  const progress = result.breakEvenProgress ?? null;
  // Finding 107 (h): the planned classes alone are no goal of a month.
  return progress === null ? (
    <StatTile
      bigLabel
      size="large"
      label="Punto de equilibrio"
      figure="—"
      line="Registra tus gastos del mes y te decimos cuánto falta cobrar."
    />
  ) : (
    <StatTile
      bigLabel
      size="large"
      label="Punto de equilibrio"
      figure={formatBolivianos(result.breakEvenCentavos)}
      line={
        <>
          <p>Costos del mes más el impuesto</p>
          <p className="tipo-compacto-500 tabular">
            {progress.missingCentavos === 0
              ? "Llegaste a la meta del mes"
              : `Te faltan ${formatBolivianos(progress.missingCentavos)} por cobrar`}
          </p>
        </>
      }
    />
  );
}

// Follow-up 201: one Bolivia month. Cash income, the tax, the result, the
// break-even and each cost, all from the month's real costs (owner,
// 2026-12-23): the opening budget is kept and no longer shown.
export function FinancePanel({
  month,
  onMonthChange,
}: {
  month: string;
  onMonthChange: (month: string) => void;
}) {
  const query = useQuery(monthResultQueryOptions(month));
  const result = query.data;
  const costs = result?.costs;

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
              line={
                <>
                  <p>
                    Ingresos menos impuesto y costos del mes, pagados y por
                    pagar
                  </p>
                  {(costs?.expectedCentavos ?? 0) === 0 ? null : (
                    <p className="tipo-compacto-500 tabular">
                      {`Por pagar ${formatBolivianos(costs?.expectedCentavos ?? 0)}`}
                    </p>
                  )}
                </>
              }
            />
            <GoalTile result={result} />
          </div>
          {costs === undefined ? null : (
            <MonthCosts result={result} costs={costs} />
          )}
        </>
      )}
    </div>
  );
}
