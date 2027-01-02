import type { AdministratorSessionRosterDto } from "@pilates/api-contracts";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { PageNotice } from "../components/page/page-notice";
import { LoadingNotice, QueryFailure } from "../components/page/query-failure";
import { Button } from "../components/ui/button";
import { Plus } from "../components/ui/icons";
import { InlineError } from "../components/ui/inline-error";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { studioRulesQueryOptions } from "../studio-rules/studio-rules-queries";
import { waitlistClosedLine } from "./booking-problems";
import { RemoveBookingAction } from "./remove-booking-action";
import { SessionRoster } from "./session-roster";
import { isInsideWindow } from "./session-seats";

// FIX-091 (W1, Editar clase A): the Reservas tab. Who booked and who waits,
// and under them the button to book a Client (or add her to the waitlist
// when the class is full). A past class shows the lists alone. W1: «Quitar»
// on each booking of a class still to come.
export function SessionBookingsTab({
  roster,
  sessionId,
  startsAt,
  branchId,
  full,
  past,
  onBook,
}: {
  roster: UseQueryResult<AdministratorSessionRosterDto>;
  sessionId: string;
  startsAt: string;
  branchId: string;
  full: boolean;
  past: boolean;
  onBook: () => void;
}) {
  const [notice, setNotice] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  // Booking ADR-0022: nobody books before the studio opens booking.
  const rules = useQuery(studioRulesQueryOptions());
  const closed = rules.data?.bookingOpen === false;
  // V02-06: nobody joins the waitlist inside the Cancellation Window.
  const waitlistClosed =
    full &&
    rules.data !== undefined &&
    isInsideWindow(startsAt, rules.data.cancellationWindowMinutes);

  return (
    <>
      {notice === null ? null : <PageNotice>{notice}</PageNotice>}
      {roster.isPending ? (
        <LoadingNotice rows={3}>Cargando quiénes reservaron…</LoadingNotice>
      ) : roster.isError ? (
        <QueryFailure
          error={roster.error}
          what="quiénes reservaron"
          onRetry={() => void roster.refetch()}
        />
      ) : (
        <SessionRoster
          roster={roster.data}
          actionFor={
            past
              ? undefined
              : (booking) => (
                  <RemoveBookingAction
                    sessionId={sessionId}
                    branchId={branchId}
                    bookingId={booking.bookingId}
                    clientName={booking.clientName}
                    startsAt={startsAt}
                    windowMinutes={rules.data?.cancellationWindowMinutes}
                    onRemoved={setNotice}
                    onFailure={setFailure}
                  />
                )
          }
        />
      )}
      {failure === null ? null : <InlineError>{failure}</InlineError>}
      {past || closed ? null : waitlistClosed ? (
        <NeutralNotice icon="info">{waitlistClosedLine}</NeutralNotice>
      ) : (
        <Button
          variant="secondary"
          className="min-[700px]:self-start"
          onClick={onBook}
        >
          <Plus aria-hidden="true" />
          {full ? "Agregar a la lista de espera" : "Reservar a una clienta"}
        </Button>
      )}
    </>
  );
}
