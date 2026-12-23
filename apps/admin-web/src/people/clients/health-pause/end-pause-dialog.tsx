import type { HealthPauseDto } from "@pilates/api-contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SummaryRows } from "../../../components/panel/summary-rows";
import { ConfirmDialog } from "../../../components/ui/confirm-dialog";
import { InlineError } from "../../../components/ui/inline-error";
import { boliviaToday } from "../../../lib/bolivia-time";
import { PauseEffectRows } from "../../../plan-pause/pause-effect-rows";
import { healthPauseEffects } from "../../../plan-pause/pause-effects";
import { studioRulesQueryOptions } from "../../../studio-rules/studio-rules-queries";
import {
  endCopy,
  firstNameOf,
  pauseRefusal,
  wasChanged,
} from "./health-pause-copy";
import { endPreviewQueryOptions, sendEnd } from "./health-pause-queries";
import { PauseLoading } from "./pause-loading";

/**
 * 347 (RW-pausa-salud-terminar, -quitar): what ending the pause today, or
 * removing one that has not run, does, and then the question.
 */
export function EndPauseDialog({
  pause,
  clientName,
  onClose: close,
  onSaved,
}: {
  pause: HealthPauseDto;
  clientName: string;
  onClose: () => void;
  onSaved: (notified: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const today = boliviaToday();
  const firstName = firstNameOf(clientName);
  const copy = endCopy(pause, firstName, today);
  // Ended before the studio opens booking, she still cannot book.
  const rules = useQuery(studioRulesQueryOptions());
  const closed = rules.data?.bookingOpen === false;
  const query = useQuery(endPreviewQueryOptions(pause));
  const preview = query.data;
  const end = useMutation({
    mutationFn: () => sendEnd(pause),
    onSuccess: () => {
      onSaved(preview?.notifiesClient === true);
      void queryClient.invalidateQueries();
    },
    onError: (error) => {
      if (wasChanged(error)) void queryClient.invalidateQueries();
    },
  });
  // Any other refusal is read here first: the file may no longer have it.
  const onClose = () => {
    close();
    if (pauseRefusal(end.error ?? query.error, false) !== null) {
      void queryClient.invalidateQueries();
    }
  };

  if (preview === undefined) {
    const refusal = pauseRefusal(query.error, false);
    return (
      <ConfirmDialog
        open
        onOpenChange={onClose}
        title={copy.title}
        confirmLabel="Reintentar"
        tone="primary"
        busy={query.isFetching}
        blockedAction={query.isPending || refusal !== null ? null : undefined}
        onConfirm={() => void query.refetch()}
      >
        {query.isPending ? (
          <PauseLoading />
        ) : (
          <InlineError>
            {refusal?.text ?? "No pudimos cargar sus clases."}
          </InlineError>
        )}
      </ConfirmDialog>
    );
  }
  return (
    <ConfirmDialog
      open
      onOpenChange={onClose}
      title={copy.title}
      confirmLabel={copy.action}
      tone={copy.removes ? "destructive" : "primary"}
      busy={end.isPending}
      onConfirm={() => end.mutate()}
    >
      {closed && !copy.removes ? null : <p>{copy.line}</p>}
      <SummaryRows boxed>
        <PauseEffectRows
          effects={healthPauseEffects(preview, firstName, today)}
        />
      </SummaryRows>
      {end.isError ? (
        <InlineError>
          {pauseRefusal(end.error, false)?.text ??
            "No pudimos terminar la pausa."}
        </InlineError>
      ) : null}
    </ConfirmDialog>
  );
}
