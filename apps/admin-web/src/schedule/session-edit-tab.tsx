import type {
  AdministratorSessionAvailabilityDto,
  SessionCancellationDto,
} from "@pilates/api-contracts";
import { useState } from "react";
import { InlineError } from "../components/ui/inline-error";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { CancelSessionAction } from "./cancel-session-action";
import { OccurrenceForm } from "./occurrence-form";

// FIX-091 (W1, Editar clase A): the Editar tab changes only this class
// («Solo esta clase», follow-up 39) and keeps its cancellation under the
// save. A class of a weekly series points to the Serie semanal tab for the
// rest of the series.
export function SessionEditTab({
  session,
  branchId,
  onDone,
  onUnreached,
}: {
  session: AdministratorSessionAvailabilityDto;
  branchId: string;
  onDone: (notice: string | null) => void;
  onUnreached: (result: SessionCancellationDto) => void;
}) {
  const [failure, setFailure] = useState<string | null>(null);
  // 3-A2-02: a refused cancellation is told over its own button.
  const [refusal, setRefusal] = useState<string | null>(null);

  return (
    <>
      {session.sessionScheduleId === null ? null : (
        <NeutralNotice icon="info" still>
          Cambia solo esta clase. Para cambiar la serie, usa Serie semanal.
        </NeutralNotice>
      )}
      <OccurrenceForm
        session={session}
        branchId={branchId}
        failure={failure}
        onFailure={setFailure}
        onDone={onDone}
      />
      {refusal === null ? null : <InlineError>{refusal}</InlineError>}
      <CancelSessionAction
        session={session}
        branchId={branchId}
        onDone={onDone}
        onUnreached={onUnreached}
        onFailure={setRefusal}
      />
    </>
  );
}
