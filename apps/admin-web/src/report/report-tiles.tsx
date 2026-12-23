import type { ExpenseReportDto, IncomeReportDto } from "@pilates/api-contracts";
import { StatTile, StatTiles } from "../components/ui/stat-tile";
import { formatBolivianos, formatSignedBolivianos } from "../lib/money";

const Line = ({ children }: { children: string }) => <p>{children}</p>;

const Detail = ({ children }: { children: string }) => (
  <p className="tabular">{children}</p>
);

/**
 * FIX-091 (W5 B): AW16's three figures, Entró, Salió and Quedó. The lines
 * under them say what each figure counts for the chosen scope (CONTEXT-MAP:
 * only cash income and a Branch's Expenses count for a Branch); Entró adds
 * how it compares with the month before. All three go by the date the money
 * moved; the break-even is another account, in Finanzas.
 */
export function ReportTiles({
  income,
  expenses,
  branchName,
  change,
}: {
  income: IncomeReportDto;
  expenses: ExpenseReportDto;
  branchName: string | undefined;
  /** «+12 % que octubre», only when the range is one month. */
  change: string | null;
}) {
  return (
    <StatTiles className="grid-cols-1 gap-2.5">
      <StatTile
        bigLabel
        size="large"
        label="Entró"
        tone="destacado"
        figure={formatBolivianos(income.totalCentavos)}
      >
        <div className="flex flex-col gap-1 tipo-secundario">
          {change === null ? null : (
            <p className="tipo-compacto-500">{change}</p>
          )}
          {branchName === undefined ? (
            <>
              <Line>Pagos confirmados en el rango</Line>
              <Detail>
                {`Efectivo ${formatBolivianos(income.byMethod.cash)} · QR ${formatBolivianos(income.byMethod.transfer)}`}
              </Detail>
              <Detail>
                {`Planes ${formatBolivianos(income.byKind.plan)} · Evaluaciones ${formatBolivianos(income.byKind.evaluation)}`}
              </Detail>
            </>
          ) : (
            <Line>{`Pagos en efectivo cobrados en ${branchName}`}</Line>
          )}
        </div>
      </StatTile>
      <StatTile
        bigLabel
        size="large"
        label="Salió"
        figure={formatBolivianos(expenses.totalCentavos)}
        line={
          branchName === undefined
            ? "Sueldos y gastos pagados en estas fechas"
            : `Gastos registrados en ${branchName}`
        }
      />
      <StatTile
        bigLabel
        size="large"
        label="Quedó"
        figure={formatSignedBolivianos(
          income.totalCentavos - expenses.totalCentavos,
        )}
        line="Lo que entró menos lo que salió en estas fechas"
      />
    </StatTiles>
  );
}
