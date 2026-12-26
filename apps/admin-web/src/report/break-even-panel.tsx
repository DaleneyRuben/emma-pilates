import type { MonthResultDto } from "@pilates/api-contracts";
import { SidePanel, SidePanelBody } from "../components/panel/side-panel";
import { SummaryRow, SummaryRows } from "../components/panel/summary-rows";
import { addMonths, monthName } from "../lib/bolivia-time";
import { formatBolivianos } from "../lib/money";
import { joinedCosts, unpaidCostName } from "./cost-names";

function Part({
  title,
  centavos,
  rows,
}: {
  title: string;
  centavos: number;
  rows: readonly { label: string; centavos: number }[];
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-3 text-texto">
      <div className="flex items-baseline justify-between gap-2 tipo-titulo-seccion">
        <h3>{title}</h3>
        <span className="whitespace-nowrap">{formatBolivianos(centavos)}</span>
      </div>
      {rows.length === 0 ? null : (
        <SummaryRows>
          {rows.map((row) => (
            <SummaryRow key={row.label} label={row.label} figure wideLabel>
              <span className="whitespace-nowrap">
                {formatBolivianos(row.centavos)}
              </span>
            </SummaryRow>
          ))}
        </SummaryRows>
      )}
    </section>
  );
}

function pendingRows(costs: NonNullable<MonthResultDto["costs"]>) {
  const lines = (costs.lines ?? []).filter((line) => line.pendingCentavos > 0);
  const expenses = lines.filter((line) => line.kind === "expense");
  return [
    ...(expenses.length === 0
      ? []
      : [
          {
            label: joinedCosts(expenses),
            centavos: expenses.reduce(
              (total, line) => total + line.pendingCentavos,
              0,
            ),
          },
        ]),
    ...lines
      .filter((line) => line.kind !== "expense")
      .map((line) => ({
        label: unpaidCostName(line, costs),
        centavos: line.pendingCentavos,
      })),
  ];
}

/**
 * «Cómo se calcula» (owner, 2026-12-23): what is paid, what is still to pay
 * and the tax add up to the month's goal. A panel on the laptop, a page on
 * the phone.
 */
export function BreakEvenPanel({
  result,
  open,
  onClose,
}: {
  result: MonthResultDto;
  open: boolean;
  onClose: () => void;
}) {
  const { costs } = result;
  if (costs === undefined) return null;
  const month = monthName(result.month.slice(0, 7));
  const taxCentavos = costs.taxCentavos ?? 0;
  return (
    <SidePanel
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="Cómo se calcula"
      description={`${month} · todo el estudio`}
    >
      <SidePanelBody>
        <Part
          title="Ya pagado"
          centavos={costs.registeredCentavos}
          rows={[
            {
              label: "Gastos registrados",
              centavos: costs.registeredExpensesCentavos ?? 0,
            },
            {
              label: "Sueldos",
              centavos: costs.registeredSalariesCentavos ?? 0,
            },
          ]}
        />
        <Part
          title="Falta pagar"
          centavos={costs.expectedCentavos}
          rows={pendingRows(costs)}
        />
        <Part
          title="Impuesto"
          centavos={taxCentavos}
          rows={[
            {
              label: `${result.taxRatePercent} % de lo que cobres hasta la meta`,
              centavos: taxCentavos,
            },
          ]}
        />
        <p className="flex items-baseline justify-between gap-2 pt-2.5 tipo-titulo-seccion text-texto">
          <span>Meta de {month}</span>
          <span className="whitespace-nowrap">
            {formatBolivianos(result.breakEvenCentavos)}
          </span>
        </p>
        <p className="tipo-secundario text-texto">
          Cuando registras un pago, el monto real reemplaza al esperado.
        </p>
        {costs.payStartsNextMonth === true ? (
          <p className="tipo-secundario text-texto">
            {`Los sueldos de ${month} cuentan en ${monthName(addMonths(result.month.slice(0, 7), 1))}, cuando se pagan.`}
          </p>
        ) : null}
      </SidePanelBody>
    </SidePanel>
  );
}
