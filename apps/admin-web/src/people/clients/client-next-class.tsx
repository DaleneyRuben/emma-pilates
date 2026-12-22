import { useQuery } from "@tanstack/react-query";
import { ClassItem } from "./client-class-item";
import { ClientFileSection } from "./client-file-list";
import { clientBookingsQueryOptions } from "./client-file-queries";

// 345: the first class she has booked, from the read Reservas makes; the row
// opens that tab. A place on a waitlist is not hers yet.
export function ClientNextClass({
  clientId,
  onOpen,
}: {
  clientId: string;
  onOpen: () => void;
}) {
  const bookings = useQuery(clientBookingsQueryOptions(clientId));
  return (
    <ClientFileSection
      title="Próxima clase"
      query={bookings}
      what="su próxima clase"
      loading="Cargando su próxima clase…"
      empty="No tiene clases reservadas."
      rowCount={1}
    >
      {(items) => {
        const [next] = items
          .filter((item) => item.kind === "booking")
          .sort((one, other) => one.startsAt.localeCompare(other.startsAt));
        return next === undefined
          ? null
          : [<ClassItem key={next.sessionId} item={next} onOpen={onOpen} />];
      }}
    </ClientFileSection>
  );
}
