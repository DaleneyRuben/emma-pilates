import type { MonthKpisDto } from "@pilates/api-contracts";
import { useQueries } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { LoadingTiles } from "../components/page/loading-tiles";
import { PageHeader } from "../components/page/page-header";
import { QueryFailure } from "../components/page/query-failure";
import { MonthStepper } from "../components/table/month-stepper";
import {
  AccountantDetail,
  type AccountantRow,
} from "../components/ui/accountant-detail";
import { addMonths, boliviaMonth } from "../lib/bolivia-time";
import { formatBolivianos } from "../lib/money";
import { RecommendationsSection } from "../recommendations/recommendations-page";
import { hasAmounts, monthKpisQueryOptions } from "./indicator-queries";
import { MonthCards, MonthMoney } from "./month-cards";
import { MonthClasses } from "./month-classes";
import { MonthQuestion } from "./month-question";
import { monthWords } from "./month-words";
import { renewalFigure } from "./renewal";

const tenths = new Intl.NumberFormat("es-BO", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="mt-2 flex flex-col gap-3.5">
      <h2 className="tipo-titulo-seccion text-texto">{title}</h2>
      {children}
    </section>
  );
}

const accountantRows = (
  kpis: MonthKpisDto,
  current: boolean,
): AccountantRow[] => [
  ...(hasAmounts(kpis)
    ? [
        {
          name: "Cobrado",
          figure: formatBolivianos(kpis.cashCentavos),
          note: "Planes y evaluaciones confirmados en el mes.",
        },
        {
          name: "Devengado",
          figure: formatBolivianos(kpis.accruedCentavos),
          note: "Días de plan ya pasados en el mes, más evaluaciones.",
        },
        {
          name: "Diferido",
          figure: formatBolivianos(kpis.deferredCentavos),
          note: `Días de plan cobrados que todavía ${current ? "faltan" : "faltaban"}.`,
        },
      ]
    : []),
  {
    name: "Ocupación",
    figure: `${kpis.occupancyPercent} %`,
    note: "Reservas entre lugares de las clases dadas.",
  },
  {
    name: "Clientas por clase",
    figure: tenths.format(kpis.averageStudentsTimes10 / 10),
    note: "Promedio de reservas por clase.",
  },
  {
    name: "Renovación",
    figure: renewalFigure(kpis),
    note:
      kpis.renewalBase === undefined
        ? undefined
        : `${kpis.renewedClients} de ${kpis.renewalBase} planes que ${current ? "terminan" : "terminaron"} en el mes.`,
  },
];

// 9F: the month in words people use. The technical ones stay in the detail
// for the accountant, which only the Administrator sees.
export function IndicatorsPage({ readOnly = false }: { readOnly?: boolean }) {
  const latest = boliviaMonth();
  const [month, setMonth] = useState(latest);
  const series = [addMonths(month, -2), addMonths(month, -1), month];
  const queries = useQueries({
    queries: series.map((item) => monthKpisQueryOptions(item)),
  });
  const kpis = queries[2]?.data;
  const failed = queries.find((query) => query.isError);
  const words = monthWords(month, latest);

  return (
    <article className="flex flex-col gap-3.5">
      <PageHeader
        title="El mes"
        actions={
          <MonthStepper month={month} latest={latest} onChange={setMonth} />
        }
      />
      {failed !== undefined ? (
        <QueryFailure
          error={failed.error}
          what="el mes"
          onRetry={() => {
            for (const query of queries) void query.refetch();
          }}
        />
      ) : kpis === undefined ? (
        <LoadingTiles count={3}>Cargando el mes…</LoadingTiles>
      ) : (
        <MonthCards kpis={kpis} words={words} />
      )}
      {/* 3-A10-01: an answer or an error belongs to its own month. */}
      <RecommendationsSection
        key={month}
        month={month}
        words={words}
        readOnly={readOnly}
      />
      {failed !== undefined || kpis === undefined ? null : (
        <>
          {hasAmounts(kpis) ? (
            <Block title="Tu dinero">
              <MonthMoney
                cashCentavos={kpis.cashCentavos}
                deferredCentavos={kpis.deferredCentavos}
                words={words}
              />
            </Block>
          ) : null}
          <Block title="Tus clases">
            <MonthClasses
              kpis={kpis}
              words={words}
              points={series.map((item, index) => ({
                month: item,
                sessionsHeld: queries[index]?.data?.sessionsHeld ?? null,
              }))}
            >
              {/* 6-04: only the Administrator asks. */}
              {readOnly ? null : <MonthQuestion key={month} month={month} />}
            </MonthClasses>
          </Block>
          {readOnly ? null : (
            <AccountantDetail rows={accountantRows(kpis, words.current)} />
          )}
        </>
      )}
    </article>
  );
}
