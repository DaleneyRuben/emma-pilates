import {
  listSessionAvailability,
  listUpcomingBookings,
  useListBranches,
  type SessionAvailabilityDto,
  type UpcomingBookingDto,
} from "@pilates/api-contracts";
import { boliviaCivilDate, civilDateRange, hasStarted } from "@pilates/mobile-core";
import { useQuery } from "@tanstack/react-query";

import { useClientFetcher } from "../client-fetcher";

/** What moving a Booking needs to know of it, from Mis reservas or the class detail. */
export type MovingBooking = Pick<
  UpcomingBookingDto,
  "bookingId" | "classTypeName" | "endsAt" | "sessionId" | "startsAt" | "trainerName"
>;

type SameDayAlternatives = {
  /** The classes of that day the server would take the move to. */
  options: SessionAvailabilityDto[];
  /** The Subscription that holds the Booking, when the server names it. */
  subscriptionId: string | undefined;
};

type Hours = { endsAt: string; startsAt: string };

const overlaps = (one: Hours, other: Hours): boolean =>
  Date.parse(one.startsAt) < Date.parse(other.endsAt) &&
  Date.parse(one.endsAt) > Date.parse(other.startsAt);

async function loadSameDayAlternatives(
  fetcher: typeof globalThis.fetch,
  branchIds: string[],
  booking: MovingBooking,
): Promise<SameDayAlternatives> {
  const { from, until } = civilDateRange(boliviaCivilDate(new Date(booking.startsAt)));
  const now = new Date();
  const [lists, own] = await Promise.all([
    Promise.all(
      branchIds.map((branchId) =>
        listSessionAvailability({ branchId, from, until, limit: 100 }, undefined, fetcher),
      ),
    ),
    listUpcomingBookings(undefined, fetcher),
  ]);
  // Without her bookings a class at the same time would be offered and then refused.
  if (own.status !== 200) throw new Error("Her bookings could not be read");
  // Nor would «No hay otras clases» be true of a Branch that did not answer.
  const classes = lists.flatMap((response) => {
    if (response.status !== 200) throw new Error("The classes could not be read");
    return response.data;
  });
  const held = own.data.filter((item) => item.kind === "booking");

  return {
    // Tester iPad 2c, idea 14: the server refuses a class that shares any
    // minute with a booking of hers, the one she is moving included.
    options: classes
      .filter(
        (session) =>
          session.availableSeats > 0 &&
          !hasStarted(session.startsAt, now) &&
          ![booking, ...held].some((item) => overlaps(item, session)),
      )
      .sort((left, right) => left.startsAt.localeCompare(right.startsAt)),
    subscriptionId: held.find((item) => item.bookingId === booking.bookingId)?.subscriptionId,
  };
}

/** The other classes of a Booking's day it can move to, in every Branch. */
export function useSameDayAlternatives(
  booking: MovingBooking | null,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const fetcher = useClientFetcher();
  const wanted = enabled && booking !== null;
  const branches = useListBranches({ fetcher, query: { enabled: wanted } });
  const branchIds = branches.data?.status === 200 ? branches.data.data.map((b) => b.id) : [];
  const alternatives = useQuery({
    enabled: wanted && branchIds.length > 0,
    queryFn: () => loadSameDayAlternatives(fetcher, branchIds, booking as MovingBooking),
    queryKey: ["reschedule-alternatives", booking?.bookingId, branchIds],
  });
  return { alternatives, branches };
}
