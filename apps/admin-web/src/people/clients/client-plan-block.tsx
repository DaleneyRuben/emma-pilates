import { Facts } from "../../components/ui/facts";
import {
  type AdminClientDetailDto,
  formatListDate,
} from "@pilates/api-contracts";
import {
  PanelBlock,
  SummaryBlock,
  SummaryRow,
  SummaryRows,
} from "../../components/panel/summary-rows";
import { ClassRing } from "../../components/ui/class-ring";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { formatDayRange } from "../../lib/day-range";
import { classesLeft } from "./client-columns";
import type { PauseSpan } from "./client-pause";

// AW22's Plan block (345): a live Plan is a card with the ring of what is
// left; her 15-day pause names its days under it and the Plan she already
// bought follows (walkthrough n.º 60).
export function ClientPlanBlock({
  view,
  paused,
  pause,
}: {
  view: AdminClientDetailDto["subscription"];
  /** A pause of any kind runs today. */
  paused: boolean;
  /** Her 15-day pause, running or still to start. */
  pause: PauseSpan | null;
}) {
  const current = view.subscription;
  if (current == null || view.status === "none" || view.status === "expired") {
    return (
      <SummaryBlock title="Plan">
        <SummaryRow label="Plan">Sin plan activo</SummaryRow>
        {current == null || view.status === "none" ? null : (
          <SummaryRow label="Plan vencido">
            Último plan vencido el {formatListDate(current.endsOn)}.
          </SummaryRow>
        )}
      </SummaryBlock>
    );
  }
  // W1-ficha: a paid Plan that starts later is the «Próximo plan», said once.
  const startsLater = view.startsLater === true;
  const left = current.remainingClassAllowance;
  const total = current.originalClassAllowance ?? left;
  return (
    <PanelBlock title="Plan">
      <div className="flex items-center gap-3.5 rounded-tarjeta border border-borde bg-superficie p-3.5">
        <ClassRing
          left={left}
          total={total}
          label={classesLeft(left, total, current.extraClasses)}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="tipo-etiqueta">
            {startsLater
              ? "Próximo plan"
              : paused
                ? "Plan actual · en pausa"
                : "Plan actual"}
          </p>
          <p className="tipo-titulo-fila">{current.planName}</p>
          <p className="tipo-secundario tabular">
            Vigencia {formatListDate(current.startsOn)} –{" "}
            {formatListDate(current.endsOn)}
          </p>
          {current.extraClassesLine ? (
            <p className="tipo-secundario">{current.extraClassesLine}</p>
          ) : null}
        </div>
      </div>
      {pause === null ? null : (
        <NeutralNotice icon="pause">
          <strong className="tipo-boton-chico">En pausa</strong> del{" "}
          {formatDayRange(pause.startsOn, pause.endsOn)}. Vence ahora el{" "}
          {formatListDate(current.endsOn)}.
        </NeutralNotice>
      )}
      {startsLater || view.nextSubscription == null ? null : (
        <SummaryRows>
          <SummaryRow label="Próximo plan">
            <Facts>{`${view.nextSubscription.planName} · empieza el ${formatListDate(view.nextSubscription.startsOn)}`}</Facts>
          </SummaryRow>
        </SummaryRows>
      )}
    </PanelBlock>
  );
}
