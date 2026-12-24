import { useQueries } from "@tanstack/react-query";
import { noPlanEnded, renewalFigure } from "./renewal";
import { useState } from "react";
import { LoadingTiles } from "../components/page/loading-tiles";
import { QueryFailure } from "../components/page/query-failure";
import { PageHeader } from "../components/page/page-header";
import { MonthStepper } from "../components/table/month-stepper";
import { addMonths, boliviaMonth } from "../lib/bolivia-time";
import { formatBolivianos } from "../lib/money";
import { IndicatorChart } from "./indicator-chart";
import { hasAmounts, monthKpisQueryOptions } from "./indicator-queries";
import { RecommendationsSection } from "../recommendations/recommendations-page";
import { MonthNarrative } from "./month-narrative";
import { EmptyCard } from "../components/ui/empty-card";
import { StatTile, StatTiles } from "../components/ui/stat-tile";

const tenths = new Intl.NumberFormat("es-BO", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function IndicatorsPage({ readOnly = false }: { readOnly?: boolean }) {
  const latest = boliviaMonth();
  const [month, setMonth] = useState(latest);
  const series = [addMonths(month, -2), addMonths(month, -1), month];
  const queries = useQueries({
    queries: series.map((item) => monthKpisQueryOptions(item)),
  });
  const data = queries[2]?.data;
  const failed = queries.find((query) => query.isError);

  return (
    <article className="flex flex-col gap-3 md:gap-4">
      <PageHeader
        title="El mes"
        actions={
          <MonthStepper month={month} latest={latest} onChange={setMonth} />
        }
      />
      {failed !== undefined ? (
        <QueryFailure
          error={failed.error}
          what="los indicadores"
          onRetry={() => {
            for (const query of queries) void query.refetch();
          }}
        />
      ) : data === undefined ? (
        <LoadingTiles count={4}>Cargando los indicadores…</LoadingTiles>
      ) : (
        <StatTiles className="gap-2.5">
          <StatTile
            bigLabel
            size="large"
            label="Ocupación"
            tone="destacado"
            figure={`${data.occupancyPercent} %`}
          />
          <StatTile
            bigLabel
            size="large"
            label="Clientas por clase"
            figure={tenths.format(data.averageStudentsTimes10 / 10)}
          />
          <StatTile
            bigLabel
            size="large"
            label="Clientas activas"
            figure={String(data.activeClients)}
          />
          <StatTile
            bigLabel
            size="large"
            label="Renovación"
            figure={renewalFigure(data)}
            line={noPlanEnded(data) ? "Ningún plan terminó" : undefined}
          />
        </StatTiles>
      )}
      {/* 3-A10-01: an answer or an error belongs to its own month. */}
      {/* FIX-091 (W6 B): what to do comes right after the four figures. */}
      <RecommendationsSection key={month} month={month} readOnly={readOnly} />
      {failed !== undefined || data === undefined ? null : (
        <>
          {hasAmounts(data) ? (
            <StatTiles className="grid-cols-1 gap-2.5">
              <StatTile
                bigLabel
                size="large"
                label="Cobrado"
                figure={formatBolivianos(data.cashCentavos)}
              />
              <StatTile
                bigLabel
                size="large"
                label="Devengado"
                figure={formatBolivianos(data.accruedCentavos)}
              />
              <StatTile
                bigLabel
                size="large"
                label="Diferido"
                figure={formatBolivianos(data.deferredCentavos)}
              />
            </StatTiles>
          ) : null}
          {data.sessionsHeld === 0 ? (
            <EmptyCard>Sin clases dictadas en este mes.</EmptyCard>
          ) : (
            <IndicatorChart
              points={series.map((item, index) => ({
                month: item,
                // 3-A10-12: a month still loading has no bar, not a zero.
                sessionsHeld: queries[index]?.data?.sessionsHeld ?? null,
              }))}
            />
          )}
          {/* 6-04: this read is only for the Administrator. */}
          {readOnly ? null : <MonthNarrative key={month} month={month} />}
        </>
      )}
    </article>
  );
}
