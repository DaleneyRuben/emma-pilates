import {
  type ClientEmailDeliveryDto,
  getClientEmailDelivery,
  getGetClientEmailDeliveryQueryKey,
} from "@pilates/api-contracts";
import { queryOptions } from "@tanstack/react-query";
import { adminFetch } from "../../api/fetcher";

/**
 * Whether her address bounced. The address she has now is part of the key,
 * so a changed one is asked again.
 */
export const clientEmailDeliveryQueryOptions = (
  clientId: string,
  email?: string,
) =>
  queryOptions({
    queryKey: [...getGetClientEmailDeliveryQueryKey(clientId), email ?? null],
    queryFn: async ({ signal }) =>
      (await getClientEmailDelivery(clientId, { signal }, adminFetch))
        .data as ClientEmailDeliveryDto,
    staleTime: 0,
  });
