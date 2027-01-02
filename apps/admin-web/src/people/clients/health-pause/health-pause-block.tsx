import { useQuery } from "@tanstack/react-query";
import { studioRulesQueryOptions } from "../../../studio-rules/studio-rules-queries";
import { formatListDate } from "@pilates/api-contracts";
import { useState } from "react";
import {
  PanelBlock,
  SummaryRow,
  SummaryRows,
} from "../../../components/panel/summary-rows";
import { Button } from "../../../components/ui/button";
import { boliviaToday } from "../../../lib/bolivia-time";
import { EndPauseDialog } from "./end-pause-dialog";
import {
  canBookOn,
  endCopy,
  firstNameOf,
  lastChangeBy,
} from "./health-pause-copy";
import { HealthPauseDialog } from "./health-pause-dialog";
import type { WholePause } from "./whole-pauses";

/**
 * 347 (RW-pausa-salud-en-curso, -futura): the health pause her Plan is in,
 * or the one it will have, with its private note and what to do with it.
 * Two Plans may share it: it is still one (354, RW-pausa-salud-repartida).
 */
export function HealthPauseBlock({
  clientId,
  clientName,
  pause,
  onSaved,
}: {
  clientId: string;
  clientName: string;
  pause: WholePause;
  onSaved: (notified: boolean) => void;
}) {
  const [asking, setAsking] = useState<"change" | "end" | null>(null);
  const studioRules = useQuery(studioRulesQueryOptions()).data;
  const copy = endCopy(pause, firstNameOf(clientName), boliviaToday());
  const moved = pause.planEndsOn !== pause.planEndsOnBefore;
  const granted = lastChangeBy(pause, "granted");
  const changed = lastChangeBy(pause, "changed");
  const close = () => setAsking(null);
  const saved = (notified: boolean) => {
    close();
    onSaved(notified);
  };
  return (
    <PanelBlock title="Pausa por salud">
      <SummaryRows>
        <SummaryRow label={pause.state === "active" ? "Desde" : "Empieza"}>
          {formatListDate(pause.startsOn)}
        </SummaryRow>
        <SummaryRow label="Hasta">{formatListDate(pause.endsOn)}</SummaryRow>
        {canBookOn(pause.canBookFrom, studioRules) ? (
          <SummaryRow label="Puede reservar desde">
            {formatListDate(pause.canBookFrom)}
          </SummaryRow>
        ) : null}
        <SummaryRow label="Vence">
          {`${formatListDate(pause.planEndsOn)}${moved ? ` (antes ${formatListDate(pause.planEndsOnBefore)})` : ""}`}
        </SummaryRow>
        {granted === null ? null : (
          <SummaryRow label="La dio">{granted}</SummaryRow>
        )}
        {changed === null ? null : (
          <SummaryRow label="La cambió">{changed}</SummaryRow>
        )}
        {pause.note === null ? null : (
          <SummaryRow label="Nota">{pause.note}</SummaryRow>
        )}
      </SummaryRows>
      {pause.note === null ? null : (
        <p className="tipo-secundario">
          La nota solo la ven administración y coordinación.
        </p>
      )}
      <div className="flex flex-col gap-2 min-[700px]:flex-row min-[700px]:flex-wrap min-[700px]:items-center min-[700px]:gap-2.5">
        {/* 354: the API moves one Plan's days, never those of two. */}
        {pause.shared ? null : (
          <Button variant="secondary" onClick={() => setAsking("change")}>
            Cambiar pausa
          </Button>
        )}
        <Button
          variant={copy.removes ? "destructive" : "secondary"}
          onClick={() => setAsking("end")}
        >
          {copy.action}
        </Button>
      </div>
      {asking === "change" ? (
        <HealthPauseDialog
          clientId={clientId}
          clientName={clientName}
          pause={pause}
          onClose={close}
          onSaved={saved}
        />
      ) : null}
      {asking === "end" ? (
        <EndPauseDialog
          pause={pause}
          clientName={clientName}
          onClose={close}
          onSaved={saved}
        />
      ) : null}
    </PanelBlock>
  );
}
