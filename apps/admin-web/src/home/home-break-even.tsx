import type { MonthResultDto } from "@pilates/api-contracts";
import { formatMoney } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { countFormat } from "../components/table/pagination";
import { ChartColumn } from "../components/ui/icons";
import { monthName } from "../lib/bolivia-time";
import { cn } from "../lib/cn";
import { monthResultQueryOptions } from "../report/finance-queries";
import { bone, CardFailure, SummaryCard } from "./home-cards";

type Progress = NonNullable<MonthResultDto["breakEvenProgress"]>;

/** What is missing, in whole 8-class Plans at the list and founder price. */
function plansLine({ listPlans, founderPlans }: Progress): string | null {
  if (listPlans === undefined || founderPlans === undefined) return null;
  const plans =
    listPlans === 1
      ? "Es 1 plan de 8 clases"
      : `Son unos ${countFormat.format(listPlans)} planes de 8 clases`;
  return founderPlans === listPlans
    ? `${plans}.`
    : `${plans}, o ${countFormat.format(founderPlans)} al precio de fundadora.`;
}

function Goal({
  result,
  progress,
}: {
  result: MonthResultDto;
  progress: Progress;
}) {
  const reached = progress.missingCentavos === 0;
  // Never a full bar while something is missing.
  const percent = reached
    ? 100
    : Math.floor((result.cashIncomeCentavos * 100) / result.breakEvenCentavos);
  const collected = `Cobraste ${formatMoney(result.cashIncomeCentavos)} de ${formatMoney(result.breakEvenCentavos)}`;
  const plans = reached ? null : plansLine(progress);
  return (
    <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-5">
      {reached ? (
        <p className="py-0.5 tipo-cifra">Llegaste a la meta del mes.</p>
      ) : (
        <div className="flex flex-col">
          <p className="tipo-secundario max-md:hidden">Te faltan</p>
          <p className="tipo-secundario md:hidden">
            En todo el estudio, te faltan
          </p>
          <p className="tipo-cifra-grande whitespace-nowrap">
            {formatMoney(progress.missingCentavos)}
          </p>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <p className="tipo-compacto-500 tabular">{collected}</p>
        <span
          role="progressbar"
          aria-label={collected}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-2 w-full overflow-hidden rounded-full bg-suave"
        >
          <span
            className="block h-full rounded-full bg-primario"
            style={{ width: `${percent}%` }}
          />
        </span>
        {plans === null ? null : (
          <p className="tipo-secundario tabular">{plans}</p>
        )}
      </div>
    </div>
  );
}

/**
 * How far the month is from covering its costs, for the Administrator only:
 * the server's own figure, the one Finanzas and Informes show. It is the
 * whole studio's, whatever Branch is selected.
 */
export function BreakEvenCard({ month }: { month: string }) {
  const query = useQuery(monthResultQueryOptions(month));
  const result = query.data;
  const progress = result?.breakEvenProgress ?? null;
  return (
    <SummaryCard
      title="Punto de equilibrio"
      icon={ChartColumn}
      aside={
        <>
          {monthName(month)}
          <span className="max-md:hidden"> · todo el estudio</span>
        </>
      }
      link={{
        to: "/informes/dinero",
        search: { branch: "all", vista: "finanzas" },
        label: "Ver Finanzas",
      }}
    >
      {result !== undefined ? (
        progress === null ? (
          <p className="tipo-compacto">Carga tu presupuesto para calcularlo</p>
        ) : (
          <Goal result={result} progress={progress} />
        )
      ) : query.isError ? (
        <CardFailure>No pudimos cargar el punto de equilibrio.</CardFailure>
      ) : (
        <>
          <p className="tipo-compacto">Cargando el punto de equilibrio…</p>
          <span aria-hidden="true" className={cn(bone, "h-[34px] w-1/2")} />
          <span aria-hidden="true" className={cn(bone, "h-3 w-4/5")} />
        </>
      )}
    </SummaryCard>
  );
}
