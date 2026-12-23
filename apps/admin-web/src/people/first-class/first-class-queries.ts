import {
  getListFirstClassQueryKey,
  listFirstClass,
  type FirstClassListDto,
} from "@pilates/api-contracts";
import { queryOptions } from "@tanstack/react-query";
import { adminFetch } from "../../api/fetcher";
import { contactListsInterval } from "../contact-alerts/contact-lists";

export const firstClassQueryOptions = () =>
  queryOptions({
    queryKey: getListFirstClassQueryKey(),
    queryFn: async ({ signal }) =>
      (await listFirstClass({ signal }, adminFetch)).data as FirstClassListDto,
    refetchInterval: contactListsInterval,
  });
