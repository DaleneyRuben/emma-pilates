import { Facts } from "../components/ui/facts";
import type { MonthCostsDto, MonthResultDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { MonthStepper } from "../components/table/month-stepper";
import { LoadingTiles } from "../components/page/loading-tiles";
import { QueryFailure } from "../components/page/query-failure";
import { AccountantDetail } from "../components/ui/accountant-detail";
import { MoneyCard, moneyCardsClass } from "../components/ui/money-card";
import { TextLink } from "../components/ui/text-link";
import { boliviaMonth, monthName } from "../lib/bolivia-time";
import { formatBolivianos, formatSignedBolivianos } from "../lib/money";
import { BreakEvenPanel } from "./break-even-panel";
import { costName } from "./cost-names";
import { monthResultQueryOptions } from "./finance-queries";
import { PlainTable } from "./plain-table";
import { ReportBlock } from "./report-block";

const some = (centavos: number) =>
  centavos === 0 ? null : formatBolivianos(centavos);

function CostsTable({ title, costs }: { title: string; costs: MonthCostsDto }) {
  return (
    <PlainTable
      label={title}
      first="Costo"
      columns={["Pagado", "Por pagar"]}
      width="150px"
      rows={[
        ...(costs.lines ?? []).map((line, index) => ({
          key: `${index}:${line.kind}`,
          name: costName(line, costs.salaryMonths),
          figures: [some(line.paidCentavos), some(line.pendingCentavos)],
        })),
        {
          key: "total",
          name: "Total",
          total: true,
          figures: [
            formatBolivianos(costs.registeredCentavos),
            formatBolivianos(costs.expectedCentavos),
          ],
        },
      ]}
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
  const title = `Lo que cuesta ${monthName(result.month.slice(0, 7))}`;
  return (
    <ReportBlock
      title={title}
      aside={
        <TextLink onClick={() => setExplaining(true)}>
          Ver cómo se calcula
        </TextLink>
      }
    >
      <CostsTable title={title} costs={costs} />
      <BreakEvenPanel
        result={result}
        open={explaining}
        onClose={() => setExplaining(false)}
      />
    </ReportBlock>
  );
}

/** What came in, what the month needs, and what is missing or left. */
function GoalCards({ result }: { result: MonthResultDto }) {
  const name = monthName(result.month.slice(0, 7));
  const current = result.month.slice(0, 7) === boliviaMonth();
  const { costs } = result;
  // Finding 107 (h): the planned classes alone are no goal of a month.
  const missing = result.breakEvenProgress?.missingCentavos ?? null;
  return (
    <div className={moneyCardsClass}>
      <MoneyCard
        lead
        label="Entró"
        figure={formatBolivianos(result.cashIncomeCentavos)}
      >
        <p>{`Pagos confirmados ${current ? "este mes" : `en ${name}`}.`}</p>
      </MoneyCard>
      <MoneyCard
        label="Necesitas"
        figure={
          missing === null ? "—" : formatBolivianos(result.breakEvenCentavos)
        }
      >
        {missing === null ? (
          <p>Registra tus gastos del mes y te decimos cuánto falta cobrar.</p>
        ) : costs === undefined ? undefined : (
          <p>
            <Facts>{`Costos ${formatBolivianos(costs.registeredCentavos + costs.expectedCentavos)} · Impuesto ${formatBolivianos(costs.taxCentavos ?? 0)}`}</Facts>
          </p>
        )}
      </MoneyCard>
      {missing === 0 ? (
        <MoneyCard
          label="Te queda"
          figure={formatSignedBolivianos(result.resultCentavos)}
        >
          <p>después de los costos y el impuesto.</p>
        </MoneyCard>
      ) : (
        <MoneyCard
          label="Te falta cobrar"
          figure={missing === null ? "—" : formatBolivianos(missing)}
        >
          {missing === null ? undefined : (
            <p>{`para pagar todo lo de ${name}.`}</p>
          )}
        </MoneyCard>
      )}
    </div>
  );
}

// Follow-up 201 (9F): one Bolivia month. What came in, what the month needs,
// what is missing and each cost, all from the month's real costs (owner,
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
    <div className="flex flex-col gap-3.5">
      <MonthStepper
        month={month}
        latest={boliviaMonth()}
        onChange={onMonthChange}
      />
      {query.isError ? (
        <QueryFailure
          error={query.error}
          what="el dinero"
          onRetry={() => void query.refetch()}
        />
      ) : result === undefined ? (
        <LoadingTiles count={3}>Cargando el dinero…</LoadingTiles>
      ) : (
        <>
          <GoalCards result={result} />
          {costs === undefined ? null : (
            <MonthCosts result={result} costs={costs} />
          )}
          <AccountantDetail
            rows={[
              {
                name: "Punto de equilibrio",
                figure:
                  (result.breakEvenProgress ?? null) === null
                    ? "—"
                    : formatBolivianos(result.breakEvenCentavos),
                note: "Costos del mes más el impuesto.",
              },
              {
                name: "Impuesto de lo cobrado",
                figure: formatBolivianos(result.taxCentavos),
                note: `${result.taxRatePercent} % de ${formatBolivianos(result.cashIncomeCentavos)}.`,
              },
              {
                name:
                  month === boliviaMonth() ? "Resultado de hoy" : "Resultado",
                figure: formatSignedBolivianos(result.resultCentavos),
                note: "Lo que entró, menos su impuesto y los costos del mes.",
              },
            ]}
          />
        </>
      )}
    </div>
  );
}
