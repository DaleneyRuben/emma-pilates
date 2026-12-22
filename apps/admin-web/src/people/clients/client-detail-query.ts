import {
  getAdminClient,
  getGetAdminClientQueryKey,
  type AdminClientDetailDto,
} from "@pilates/api-contracts";
import { queryOptions } from "@tanstack/react-query";
import { adminFetch } from "../../api/fetcher";

export const clientDetailQueryOptions = (clientId: string) =>
  queryOptions({
    queryKey: getGetAdminClientQueryKey(clientId),
    queryFn: async ({ signal }) =>
      (await getAdminClient(clientId, { signal }, adminFetch))
        .data as AdminClientDetailDto,
    // The summary decides a closure (follow-up 66), so every opening reads
    // the current Bookings and Plan instead of a cached copy.
    staleTime: 0,
  });
