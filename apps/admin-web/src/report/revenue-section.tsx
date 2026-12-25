import { useQuery } from "@tanstack/react-query";
import { LoadingTiles } from "../components/page/loading-tiles";
import { QueryFailure } from "../components/page/query-failure";
import {
  AccountantDetail,
  type AccountantRow,
} from "../components/ui/accountant-detail";
import { MoneyCard } from "../components/ui/money-card";
import { boliviaMonth, monthName } from "../lib/bolivia-time";
import { formatBolivianos } from "../lib/money";
import { ReportBlock } from "./report-block";
import { revenueReportQueryOptions } from "./report-queries";

const countFormat = new Intl.NumberFormat("es-BO");

// STU-002 (9F): what is paid for days and classes still to come, and the
// month's technical figures for the accountant. Classes still owed are
// today's remaining allowance, not a month. It is studio-wide: beside one
// Branch's report it says so (finding 107). It reads the month the range
// ends in (FIX-088).
export function RevenueSection({
  month,
  branchName,
  incomeRows = [],
}: {
  month: string;
  branchName?: string;
  /** What came in on the page's own dates, which leads the detail. */
  incomeRows?: readonly AccountantRow[];
}) {
  const revenue = useQuery(revenueReportQueryOptions(month));
  const { data } = revenue;
  // A month that ended speaks in the past, as in El mes.
  const missing = month < boliviaMonth() ? "faltaban" : "faltan";
  // Beside one Branch, these figures say whose they are.
  const scope =
    branchName === undefined
      ? null
      : branchName === ""
        ? "Todo el estudio: no se separa por sucursal."
        : `Todo el estudio, no solo ${branchName}: no se separa por sucursal.`;
  const noted = (counts: string) =>
    scope === null ? counts : `${counts} ${scope}`;

  return (
    <>
      <ReportBlock title="Planes ya pagados">
        {scope === null ? null : <p className="-mt-2 tipo-cuerpo">{scope}</p>}
        {revenue.isError ? (
          <QueryFailure
            error={revenue.error}
            what="los planes ya pagados"
            onRetry={() => {
              void revenue.refetch();
            }}
          />
        ) : data === undefined ? (
          <LoadingTiles count={2}>Cargando los planes ya pagados…</LoadingTiles>
        ) : (
          <div className="grid gap-2.5 min-[700px]:grid-cols-2 md:gap-3.5">
            <MoneyCard
              label={`Te pagaron por días que ${missing}`}
              figure={formatBolivianos(data.deferredCentavos)}
            >
              <p>Incluye planes de meses anteriores.</p>
            </MoneyCard>
            <MoneyCard
              label="Clases que quedan por tomar"
              figure={countFormat.format(data.classesStillOwed)}
            >
              <p>En los planes que hoy están activos.</p>
            </MoneyCard>
          </div>
        )}
      </ReportBlock>
      {data === undefined && incomeRows.length === 0 ? null : (
        <AccountantDetail
          rows={[
            ...incomeRows,
            ...(data === undefined
              ? []
              : [
                  {
                    name: "Caja",
                    figure: formatBolivianos(data.cashCentavos),
                    note: noted(`Pagos confirmados en ${monthName(month)}.`),
                  },
                  {
                    name: "Devengado",
                    figure: formatBolivianos(data.accruedCentavos),
                    note: noted(
                      "Días de plan ya pasados en el mes, más evaluaciones.",
                    ),
                  },
                  {
                    name: "Diferido",
                    figure: formatBolivianos(data.deferredCentavos),
                    note: noted(
                      `Días de plan cobrados que todavía ${missing}.`,
                    ),
                  },
                ]),
          ]}
        />
      )}
    </>
  );
}
