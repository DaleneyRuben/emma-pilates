import {
  getListFirstClassQueryKey,
  listFirstClass,
  type FirstClassListDto,
} from "@pilates/api-contracts";
import { queryOptions } from "@tanstack/react-query";
import { adminFetch } from "../../api/fetcher";

export const firstClassQueryOptions = () =>
  queryOptions({
    queryKey: getListFirstClassQueryKey(),
    queryFn: async ({ signal }) =>
      (await listFirstClass({ signal }, adminFetch)).data as FirstClassListDto,
  });
