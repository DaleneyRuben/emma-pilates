import type { PendingExpenseDto } from "@pilates/api-contracts";
import { useId } from "react";
import type { PanelAction } from "../../catalog/catalog-header";
import { Button } from "../../components/ui/button";
import { IconDisc } from "../../components/ui/icon-disc";
import { CalendarDays } from "../../components/ui/icons";
import { monthName } from "../../lib/bolivia-time";
import { formatBolivianos } from "../../lib/money";
import type { Branch } from "../../shell/branch/branch-context";
import { ExpensePaymentForm } from "./expense-payment-form";
import { monthNameOf, pendingName } from "./expense-words";

/**
 * «Por pagar en noviembre» (owner, 2026-12-23): the repeated expenses the
 * month does not have yet, each with what it last cost.
 */
export function PendingExpenses({
  branch,
  month,
  pending,
  onAction,
  onSavedOn,
}: {
  branch: Branch;
  month: string;
  pending: readonly PendingExpenseDto[];
  onAction: (action: PanelAction) => void;
  onSavedOn: (month: string) => void;
}) {
  const titleId = useId();
  if (pending.length === 0) return null;
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-2 text-texto md:gap-3"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={titleId} className="tipo-titulo-seccion">
          Por pagar en {monthName(month)}
        </h2>
        <span className="tipo-secundario whitespace-nowrap tabular">
          {formatBolivianos(
            pending.reduce((total, row) => total + row.expectedCentavos, 0),
          )}
        </span>
      </div>
      <ul className="flex flex-col lineas-suaves [--linea-desde:50px] md:rounded-tarjeta md:border md:border-borde md:bg-superficie md:px-4">
        {pending.map((row) => {
          const name = pendingName(row, pending);
          return (
            <li
              key={row.recurringExpenseId}
              className="flex min-h-12 items-center gap-2.5 py-2.5"
            >
              <IconDisc>
                <CalendarDays size={20} aria-hidden="true" />
              </IconDisc>
              <span className="flex min-w-0 flex-1 flex-col gap-px break-words">
                <span className="tipo-titulo-fila">{name}</span>
                <span className="tipo-secundario tabular">
                  {formatBolivianos(row.expectedCentavos)}
                  {row.previousMonth === null
                    ? null
                    : ` en ${monthNameOf(row.previousMonth)}`}
                </span>
              </span>
              <Button
                variant="neutral"
                size="sm"
                aria-label={`Registrar pago de ${name}`}
                onClick={() =>
                  onAction({
                    label: "Registrar pago",
                    render: (done) => (
                      <ExpensePaymentForm
                        branch={branch}
                        pending={row}
                        name={name}
                        onDone={done}
                        onSavedOn={onSavedOn}
                      />
                    ),
                  })
                }
              >
                Registrar pago
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
