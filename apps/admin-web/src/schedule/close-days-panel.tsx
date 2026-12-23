import type {
  CloseStudioDto,
  StudioClosureDatesDto,
  StudioClosureDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  SidePanel,
  SidePanelBody,
  SidePanelFooter,
} from "../components/panel/side-panel";
import { Button } from "../components/ui/button";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { firstNameOf } from "../people/clients/health-pause/health-pause-copy";
import type { Branch } from "../shell/branch/branch-context";
import { CloseDaysForm, type ClosurePreview } from "./close-days-form";
import {
  closurePreviewQueryOptions,
  closureProblem,
  closureRefusal,
  mayHaveClosed,
  useCloseStudio,
} from "./close-days-queries";
import { closedSummary, closedTitle } from "./close-days-words";
import { UnreachedClients } from "./unreached-clients";

/** What was done, and whom to write to: the server says it once. */
function Closed({
  closure,
  onDone,
}: {
  closure: StudioClosureDto;
  onDone: () => void;
}) {
  const top = useRef<HTMLDivElement>(null);
  // The panel stays, so it starts again at its top, on its new title.
  useEffect(() => {
    const panel = top.current?.closest('[role="dialog"]');
    if (!panel) return;
    panel.scrollTop = 0;
    panel.querySelector<HTMLElement>("[data-slot=sheet-title]")?.focus();
  }, []);
  return (
    <>
      <div ref={top} hidden />
      <SidePanelBody>
        <NeutralNotice icon="check" still>
          {closedSummary(closure)}
        </NeutralNotice>
        {closure.unreachedClients.length === 0 ? null : (
          <UnreachedClients
            clients={closure.unreachedClients}
            messageFor={({ name, message }) =>
              `Hola, ${firstNameOf(name)}. Te escribimos de Emma Pilates Studio. ${message}`
            }
          />
        )}
      </SidePanelBody>
      <SidePanelFooter>
        <Button size="lg" onClick={onDone}>
          Listo
        </Button>
      </SidePanelFooter>
    </>
  );
}

// «Cerrar días» (owner, 2026-12-23): one step cancels the Branch's classes
// and Evaluations of those days and tells each Client once.
export function CloseDaysPanel({
  branch,
  onClose,
}: {
  branch: Branch;
  onClose: () => void;
}) {
  const [dates, setDates] = useState<StudioClosureDatesDto | null>(null);
  const close = useCloseStudio(branch.id);
  const closure = close.data;
  // Sent, and in doubt: only this very closure can be sent again.
  const [inDoubt, setInDoubt] = useState<CloseStudioDto | null>(null);
  const locked = close.isPending || inDoubt !== null;
  const send = (chosen: CloseStudioDto) => {
    if (close.isPending) return;
    const closing = inDoubt ?? chosen;
    close.mutate(closing, {
      onError: (error) =>
        setInDoubt(mayHaveClosed(error, inDoubt !== null) ? closing : null),
    });
  };
  const counted = useQuery(
    closurePreviewQueryOptions(
      branch.id,
      dates,
      !locked && closure === undefined,
    ),
  );
  const { reset } = close;
  const changeDates = useCallback(
    (next: StudioClosureDatesDto | null) => {
      reset();
      setDates(next);
    },
    [reset],
  );
  const refusal = closureRefusal(counted.error);
  const preview: ClosurePreview =
    dates === null
      ? { status: "none" }
      : counted.isError
        ? refusal === undefined
          ? { status: "failed", onRetry: () => void counted.refetch() }
          : { status: "refused", reason: refusal }
        : counted.data === undefined
          ? { status: "loading" }
          : { status: "ready", effect: counted.data };

  return (
    <SidePanel
      open
      stays={locked || closure !== undefined}
      onOpenChange={(open) => {
        // The answer names whom to write to only once: wait for it here.
        if (!open && !close.isPending) onClose();
      }}
      title={
        closure === undefined
          ? "Cerrar días"
          : closedTitle(closure.startsOn, closure.endsOn)
      }
      description={`Sucursal ${branch.name}`}
    >
      {closure === undefined ? (
        <CloseDaysForm
          preview={preview}
          busy={close.isPending}
          locked={locked}
          onEdit={reset}
          failure={close.isError ? closureProblem(close.error) : null}
          onDatesChange={changeDates}
          onSubmit={send}
        />
      ) : (
        <Closed closure={closure} onDone={onClose} />
      )}
    </SidePanel>
  );
}
