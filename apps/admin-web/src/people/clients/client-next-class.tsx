import type { AssistantClientBookingDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { ClassItem } from "./client-class-item";
import { ClientFileSection } from "./client-file-list";
import { clientBookingsQueryOptions } from "./client-file-queries";

const isBooking = (item: AssistantClientBookingDto) => item.kind === "booking";

// 345: the first class she has booked, from the read Reservas makes; the row
// opens that tab. A place on a waitlist is not hers yet.
export function ClientNextClass({
  clientId,
  quiet,
  onOpen,
}: {
  clientId: string;
  /**
   * On pause, or before her Plan starts, she has none to miss: the block shows
   * only one she has.
   */
  quiet: boolean;
  onOpen: () => void;
}) {
  const bookings = useQuery(clientBookingsQueryOptions(clientId));
  if (quiet && bookings.data !== undefined && !bookings.data.some(isBooking)) {
    return null;
  }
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
          .filter(isBooking)
          .sort((one, other) => one.startsAt.localeCompare(other.startsAt));
        return next === undefined
          ? null
          : [<ClassItem key={next.sessionId} item={next} onOpen={onOpen} />];
      }}
    </ClientFileSection>
  );
}
