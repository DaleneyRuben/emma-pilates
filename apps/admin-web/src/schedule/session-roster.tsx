import { Facts } from "../components/ui/facts";
import type {
  AdministratorRosterBookingDto,
  AdministratorSessionRosterDto,
} from "@pilates/api-contracts";
import type { ReactNode } from "react";
import { ClientPhoto } from "../components/client-photo";
import { PanelBlock } from "../components/panel/summary-rows";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { StatusPill } from "../components/ui/status-pill";

const attendance: Record<string, string> = {
  attended: "Asistió",
  no_show: "Faltó",
};

// FIX-091 (W1, Editar clase A): one card with rows, flat on the phone.
const listClass =
  "flex flex-col lineas-suaves [--linea-desde:50px] md:rounded-tarjeta md:border md:border-borde md:bg-superficie md:px-4";
const rowClass = "flex min-h-12 items-center gap-2.5 py-2.5 text-texto";

/** W1: «Primera clase», «12.ª clase», with « · Fundadora» for a founder. */
function bookingNote(booking: AdministratorRosterBookingDto): string | null {
  // An API from before W1 answers without the class number.
  if (typeof booking.classNumber !== "number") return null;
  const count =
    booking.classNumber === 1
      ? "Primera clase"
      : `${booking.classNumber}.ª clase`;
  return booking.founder ? `${count} · Fundadora` : count;
}

function BookedRow({
  booking,
  action,
}: {
  booking: AdministratorRosterBookingDto;
  action?: ReactNode;
}) {
  const outcome =
    booking.attendanceOutcome === null
      ? undefined
      : attendance[booking.attendanceOutcome];
  const note = bookingNote(booking);
  return (
    <li className={rowClass}>
      <ClientPhoto
        name={booking.clientName}
        photo={booking.clientPhoto}
        size={40}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-px break-words">
        <span className="tipo-titulo-fila">{booking.clientName}</span>
        {note === null ? null : (
          <span className="tipo-secundario">
            <Facts>{note}</Facts>
          </span>
        )}
      </span>
      {outcome === undefined ? null : (
        <StatusPill
          tone={booking.attendanceOutcome === "no_show" ? "error" : "neutral"}
        >
          {outcome}
        </StatusPill>
      )}
      {action}
    </li>
  );
}

// WEB-039 (board P02, the class panel): who booked, then the Waitlist in
// queue order. Names, faces (FIX-041) and her class number (W1): the panel
// never shows a plan or an amount.
export function SessionRoster({
  roster,
  actionFor,
}: {
  roster: AdministratorSessionRosterDto;
  /** W1: «Quitar» on each booking of a class still to come. */
  actionFor?: (booking: AdministratorRosterBookingDto) => ReactNode;
}) {
  return (
    <>
      <PanelBlock title={`Reservaron (${roster.bookings.length})`}>
        {roster.bookings.length === 0 ? (
          <NeutralNotice icon="info" still>
            Nadie reservó todavía.
          </NeutralNotice>
        ) : (
          <ul className={listClass}>
            {roster.bookings.map((booking) => (
              <BookedRow
                key={booking.bookingId}
                booking={booking}
                action={actionFor?.(booking)}
              />
            ))}
          </ul>
        )}
      </PanelBlock>
      {roster.waitlist.length === 0 ? null : (
        <PanelBlock title={`Lista de espera (${roster.waitlist.length})`}>
          <ol className={listClass}>
            {roster.waitlist.map((entry) => (
              <li key={entry.waitlistEntryId} className={rowClass}>
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-suave tipo-boton-chico tabular">
                  {entry.position}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-px break-words">
                  <span className="tipo-titulo-fila">{entry.clientName}</span>
                  <span className="tipo-secundario text-texto">
                    Entra sola si se libera un lugar
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </PanelBlock>
      )}
    </>
  );
}
