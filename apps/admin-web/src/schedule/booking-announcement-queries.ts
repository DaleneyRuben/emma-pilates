import {
  announceBooking,
  getBookingAnnouncement,
  getGetBookingAnnouncementQueryKey,
  getGetStudioRulesQueryKey,
  getGetStudioSettingsQueryKey,
  type BookingAnnouncementDto,
} from "@pilates/api-contracts";
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { adminFetch } from "../api/fetcher";

export const bookingAnnouncementQueryOptions = () =>
  queryOptions({
    queryKey: getGetBookingAnnouncementQueryKey(),
    queryFn: async ({ signal }) =>
      (await getBookingAnnouncement({ signal }, adminFetch))
        .data as BookingAnnouncementDto,
  });

// Announcing writes a new version of the studio's rules (booking ADR-0022).
export function useAnnounceBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () =>
      (await announceBooking(undefined, adminFetch))
        .data as BookingAnnouncementDto,
    onSuccess: (announced) => {
      queryClient.setQueryData(getGetBookingAnnouncementQueryKey(), announced);
      void queryClient.invalidateQueries({
        queryKey: getGetStudioRulesQueryKey(),
      });
      void queryClient.invalidateQueries({
        queryKey: getGetStudioSettingsQueryKey(),
      });
    },
    // Another Administrator may have changed the day or the classes.
    onError: () =>
      queryClient.invalidateQueries({
        queryKey: getGetBookingAnnouncementQueryKey(),
      }),
  });
}
