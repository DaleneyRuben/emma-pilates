import { useQuery } from "@tanstack/react-query";
import { StatusPill } from "../../components/ui/status-pill";
import {
  clientBookingsQueryOptions,
  clientHistoryQueryOptions,
} from "./client-file-queries";
import { ClassItem } from "./client-class-item";
import { ClientFileSection } from "./client-file-list";

// P03 Reservas: her coming classes (the waitlist marked) and the classes
// that passed, with whether she came. Booking her into a class stays on
// Horario (WEB-039).
export function ClientBookingsTab({ clientId }: { clientId: string }) {
  const bookings = useQuery(clientBookingsQueryOptions(clientId));
  const history = useQuery(clientHistoryQueryOptions(clientId));
  return (
    <>
      <ClientFileSection
        title="Próximas"
        query={bookings}
        what="sus reservas"
        loading="Cargando sus reservas…"
        empty="No tiene clases reservadas."
      >
        {(items) =>
          items.map((item) => (
            <ClassItem
              key={item.bookingId ?? item.waitlistEntryId ?? item.sessionId}
              item={item}
              status={
                item.kind === "waitlist" ? (
                  <StatusPill tone="neutral">En espera</StatusPill>
                ) : undefined
              }
            />
          ))
        }
      </ClientFileSection>
      <ClientFileSection
        title="Historial"
        query={history}
        what="su historial"
        loading="Cargando su historial…"
        empty="Todavía no tomó ninguna clase."
      >
        {(items) =>
          items.map((item) => (
            <ClassItem
              key={item.bookingId}
              item={item}
              status={
                item.outcome === "absent" ? (
                  <StatusPill tone="error">Faltó</StatusPill>
                ) : (
                  <StatusPill tone="exito">Asistió</StatusPill>
                )
              }
            />
          ))
        }
      </ClientFileSection>
    </>
  );
}
