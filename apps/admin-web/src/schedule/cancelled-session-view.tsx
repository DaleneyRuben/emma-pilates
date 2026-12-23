import type {
  AdministratorSessionAvailabilityDto,
  SessionCancellationSummaryDto,
} from "@pilates/api-contracts";
import { SidePanelBody } from "../components/panel/side-panel";
import { SummaryRow, SummaryRows } from "../components/panel/summary-rows";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { StatusPill } from "../components/ui/status-pill";
import { cancellationNote, causeLabel } from "./session-cancellation";

// FIX-042 (follow-ups 243–245): a cancelled class opens read-only: its
// cause, when it happened, and how many it had booked by then. Nothing here
// books, edits or cancels.
export function CancelledSessionView({
  session,
  cancellation,
}: {
  session: AdministratorSessionAvailabilityDto;
  cancellation: SessionCancellationSummaryDto;
}) {
  const seats =
    cancellation.cause === "schedule_paused"
      ? `0 de ${session.capacity}`
      : `${cancellation.bookedCount} de ${session.capacity} al cancelarse`;

  return (
    <SidePanelBody>
      <div className="flex">
        <StatusPill tone="error">{causeLabel(cancellation.cause)}</StatusPill>
      </div>
      <NeutralNotice icon="info" still>
        {cancellationNote(cancellation)}
      </NeutralNotice>
      <SummaryRows>
        <SummaryRow label="Instructora">{session.trainerName}</SummaryRow>
        <SummaryRow label="Lugares" figure>
          {seats}
        </SummaryRow>
      </SummaryRows>
    </SidePanelBody>
  );
}
