import { ChoiceChips } from "../../../components/form/choice-chips";
import { InlineError } from "../../../components/ui/inline-error";
import { PanelBlock } from "../../../components/panel/summary-rows";
import { payPeriodOptions } from "./pay-period-options";
import type { PayPeriodDraft } from "./use-pay-period-draft";

/**
 * RW-personal-periodo (follow-ups 339 and 339a): between «Rol y
 * sucursales» and «Código de invitación», how often a Trainer is paid, when
 * a change starts and the days paid apart before it.
 */
export function StaffPayPeriodSection({ draft }: { draft: PayPeriodDraft }) {
  return (
    <PanelBlock title="Período de pago">
      {draft.query.isError ? (
        <InlineError still>No pudimos leer su período de pago.</InlineError>
      ) : (
        <div className="flex flex-col gap-3 md:gap-3.5">
          <ChoiceChips
            legend="Cada cuánto cobra"
            showLegend
            name="payPeriod"
            value={draft.value ?? ""}
            options={payPeriodOptions}
            onChange={draft.choose}
            className="flex-wrap gap-1.5 [&>label]:flex-none"
          />
          {draft.line === null ? null : (
            <p className="tipo-secundario text-texto">{draft.line}</p>
          )}
          <p className="tipo-secundario text-texto">
            Diario, semanal (lunes a domingo), quincenal (1–15 y 16–fin de mes)
            o mensual. Se elige al crear la cuenta y empieza en mensual si no se
            cambia.
          </p>
          {draft.error === null ? null : (
            <InlineError>{draft.error}</InlineError>
          )}
        </div>
      )}
    </PanelBlock>
  );
}
