import {
  getListContactAlertsQueryKey,
  listContactAlerts,
  logClientContact,
  type ContactAlertListDto,
  type LogClientContactDto,
  type LogClientContactDtoOutcome,
  type LoggedClientContactDto,
} from "@pilates/api-contracts";
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { adminFetch } from "../../api/fetcher";
import { contactListsInterval, refreshContactLists } from "./contact-lists";

export const contactAlertListQueryOptions = () =>
  queryOptions({
    queryKey: getListContactAlertsQueryKey(),
    queryFn: async ({ signal }) =>
      (await listContactAlerts({ signal }, adminFetch))
        .data as ContactAlertListDto,
    refetchInterval: contactListsInterval,
  });

export const contactAlertCountQueryOptions = () =>
  queryOptions({
    ...contactAlertListQueryOptions(),
    select: (page) => page.totalItems,
  });

/** «Anotar contacto»: what happened, and a note. It takes her off the list. */
export function useLogContact(clientId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    // The contract types the nullable note as an object; the API takes text.
    mutationFn: async (contact: {
      outcome: LogClientContactDtoOutcome;
      note?: string;
    }) =>
      (
        await logClientContact(
          clientId,
          contact as LogClientContactDto,
          undefined,
          adminFetch,
        )
      ).data as LoggedClientContactDto,
    onSuccess: () => refreshContactLists(queryClient),
  });
}
