import {
  cancelledClassMessage,
  type AdministratorSessionAvailabilityDto,
  type SessionCancellationSummaryDto,
  type UnreachedClientDto,
} from "@pilates/api-contracts";
import { SidePanelBody } from "../components/panel/side-panel";
import { SummaryRow, SummaryRows } from "../components/panel/summary-rows";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { StatusPill } from "../components/ui/status-pill";
import { cancellationNote, causeLabel } from "./session-cancellation";
import { UnreachedClients } from "./unreached-clients";

// FIX-042 (follow-ups 243–245): a cancelled class opens read-only: its
// cause, when it happened, and how many it had booked by then. Nothing here
// books, edits or cancels.
export function CancelledSessionView({
  session,
  cancellation,
  unreached = [],
}: {
  session: AdministratorSessionAvailabilityDto;
  cancellation: SessionCancellationSummaryDto;
  /** Whom to write to, known only since it was cancelled here (idea 7). */
  unreached?: readonly UnreachedClientDto[];
}) {
  const seats =
    cancellation.cause === "schedule_paused"
      ? null // RW-horario-cancelada-pausa: it was never published.
      : `${cancellation.bookedCount} de ${session.capacity} al cancelarse`;

  return (
    <SidePanelBody>
      <div className="flex">
        <StatusPill tone="error">{causeLabel(cancellation.cause)}</StatusPill>
      </div>
      <NeutralNotice icon="info" still>
        {cancellationNote(cancellation)}
      </NeutralNotice>
      {unreached.length === 0 ? null : (
        <UnreachedClients
          clients={unreached}
          messageFor={(client) =>
            cancelledClassMessage(client, session.startsAt)
          }
        />
      )}
      <SummaryRows>
        <SummaryRow label="Instructora">{session.trainerName}</SummaryRow>
        {seats === null ? null : (
          <SummaryRow label="Lugares" figure>
            {seats}
          </SummaryRow>
        )}
      </SummaryRows>
    </SidePanelBody>
  );
}
