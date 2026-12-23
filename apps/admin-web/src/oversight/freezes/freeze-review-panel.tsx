import { decideFreeze, type FreezeReviewDto } from "@pilates/api-contracts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { adminFetch } from "../../api/fetcher";
import { ApiError } from "../../api/problem";
import {
  SidePanelBody,
  SidePanelFooter,
} from "../../components/panel/side-panel";
import { SummaryRow, SummaryRows } from "../../components/panel/summary-rows";
import { Button } from "../../components/ui/button";
import { InlineError } from "../../components/ui/inline-error";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { ConfirmDialog } from "../../components/ui/confirm-dialog";
import { formatDayCount, formatDayRange } from "../../lib/day-range";
import { PauseEffectRows } from "../../plan-pause/pause-effect-rows";
import { freezeEffects } from "../../plan-pause/pause-effects";
import { freezePendingPlanEnd } from "./freeze-format";
import {
  decidedFreezesQueryOptions,
  requestedFreezesQueryOptions,
} from "./freeze-queries";

const problemOf = (error: unknown): string | null => {
  if (error === null) return null;
  if (error instanceof ApiError) {
    switch (error.code) {
      case "freeze_access_denied":
        return "No puedes decidir una pausa.";
      case "freeze_start_in_past":
        return "La pausa ya empezó. Recházala y dile que pida otra desde mañana.";
      case "freeze_already_decided":
        return "Esta pausa ya fue decidida.";
      // 348: the sentence comes ready from the API.
      case "freeze_next_plan_paused":
        if (error.problem.detail !== undefined) return error.problem.detail;
    }
  }
  return "No pudimos guardar la decisión. Inténtalo de nuevo.";
};

/** «Trimestral 24 clases · 18 restantes»; the name alone from an older API. */
const planLine = (freeze: FreezeReviewDto): string =>
  freeze.remainingClassAllowance === undefined
    ? freeze.planName
    : `${freeze.planName} · ${freeze.remainingClassAllowance} ${
        freeze.remainingClassAllowance === 1 ? "restante" : "restantes"
      }`;

const firstName = (name: string): string => name.trim().split(/\s+/)[0] ?? "";

// FIX-091 (W16 B): «Revisar» opens one pending request with what it asks,
// her Plan, the end approving produces, and her reason, and the decision at
// the foot. Refusing asks first (FIX-089); approving is the primary action.
export function FreezeReviewPanel({
  freeze,
  onDone,
}: {
  freeze: FreezeReviewDto;
  onDone: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const [refusing, setRefusing] = useState(false);
  // W16 B/C (owner 2026-11-19): sent to the Client with a refusal only.
  const [refusalReason, setRefusalReason] = useState("");
  const reasonId = useId();
  const mutation = useMutation({
    mutationFn: (decision: "approved" | "refused") => {
      const reason = refusalReason.trim();
      return decideFreeze(
        freeze.id,
        decision === "refused" && reason !== ""
          ? { decision, refusalReason: reason }
          : { decision },
        undefined,
        adminFetch,
      );
    },
    onSuccess: async (_result, decision) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: requestedFreezesQueryOptions().queryKey,
        }),
        queryClient.invalidateQueries({
          queryKey: decidedFreezesQueryOptions().queryKey,
        }),
      ]);
      onDone(decision === "approved" ? "Pausa aprobada" : "Pausa rechazada");
    },
  });
  const problem = problemOf(mutation.error);
  const end = freezePendingPlanEnd(freeze);

  return (
    <>
      <SidePanelBody>
        <SummaryRows>
          <SummaryRow label="Pide">
            {`${formatDayRange(freeze.startsOn, freeze.endsOn)} (${formatDayCount(freeze.startsOn, freeze.endsOn)})`}
          </SummaryRow>
          <SummaryRow label="Plan">{planLine(freeze)}</SummaryRow>
          <SummaryRow label="Vencería">{end ?? "—"}</SummaryRow>
          {/* 348: the next plan she bought, and the bookings it cancels. */}
          <PauseEffectRows effects={freezeEffects(freeze)} />
          <SummaryRow label="Motivo">{freeze.reason}</SummaryRow>
        </SummaryRows>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={reasonId}>Motivo si rechazas (opcional)</Label>
          <Textarea
            id={reasonId}
            rows={3}
            maxLength={300}
            value={refusalReason}
            aria-describedby={`${reasonId}-hint`}
            onChange={(event) => setRefusalReason(event.target.value)}
          />
          <p id={`${reasonId}-hint`} className="tipo-secundario text-texto">
            {`Se lo enviamos a ${firstName(freeze.clientName)}`}
          </p>
        </div>
        {problem === null ? null : <InlineError>{problem}</InlineError>}
      </SidePanelBody>
      <SidePanelFooter>
        <Button
          busy={mutation.isPending && mutation.variables === "approved"}
          disabled={mutation.isPending}
          onClick={() => mutation.mutate("approved")}
        >
          Aprobar
        </Button>
        <Button
          variant="destructive"
          disabled={mutation.isPending}
          onClick={() => setRefusing(true)}
        >
          Rechazar
        </Button>
      </SidePanelFooter>
      <ConfirmDialog
        open={refusing}
        onOpenChange={setRefusing}
        title={`¿Rechazar la pausa de ${freeze.clientName}?`}
        confirmLabel="Sí, rechazar"
        busy={mutation.isPending}
        onConfirm={() =>
          mutation.mutate("refused", { onSettled: () => setRefusing(false) })
        }
      >
        Su plan sigue corriendo esas fechas. No se puede deshacer.
      </ConfirmDialog>
    </>
  );
}
