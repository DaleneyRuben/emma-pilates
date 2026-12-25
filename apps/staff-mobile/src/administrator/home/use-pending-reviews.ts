import {
  getListAttendanceReviewsQueryKey,
  getListDaysOffQueryKey,
  useListAttendanceReviews,
  useListDaysOff,
} from "@pilates/api-contracts";

import { readFailed } from "../../query-reads";
import { useStaffFetcher } from "../../staff-fetcher";

/** The keys Inicio refreshes for its two review tiles. */
export const pendingReviewKeys = [getListAttendanceReviewsQueryKey(), getListDaysOffQueryKey()];

/**
 * E-D01's «Asistencia por revisar» (reviews still open) and «Días libres por
 * aprobar» (pending requests), with the request the tile opens: there is no
 * list of days off, so it opens the one that starts soonest. A count is
 * undefined until it is known.
 */
export function usePendingReviews(): {
  attendanceCount: number | undefined;
  daysOffCount: number | undefined;
  failed: boolean;
  firstDayOffId: string | undefined;
} {
  const fetcher = useStaffFetcher();
  const reviews = useListAttendanceReviews({ fetcher });
  const daysOff = useListDaysOff({ fetcher });
  const open =
    reviews.data?.status === 200
      ? reviews.data.data.items.filter((review) => review.answer === null)
      : undefined;
  const pending =
    daysOff.data?.status === 200
      ? daysOff.data.data.items
          .filter((dayOff) => dayOff.state === "pending")
          .sort((a, b) => a.startsOn.localeCompare(b.startsOn))
      : undefined;
  return {
    attendanceCount: open?.length,
    daysOffCount: pending?.length,
    failed: readFailed(reviews) || readFailed(daysOff),
    firstDayOffId: pending?.[0]?.dayOffId,
  };
}
