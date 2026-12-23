import {
  getListPlansEndingQueryKey,
  listPlansEnding,
  type PlanEndingListDto,
} from "@pilates/api-contracts";
import { queryOptions } from "@tanstack/react-query";
import { adminFetch } from "../../api/fetcher";

export const plansEndingQueryOptions = () =>
  queryOptions({
    queryKey: getListPlansEndingQueryKey(),
    queryFn: async ({ signal }) =>
      (await listPlansEnding({ signal }, adminFetch)).data as PlanEndingListDto,
  });
