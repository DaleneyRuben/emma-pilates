import {
  type FirstClassItemDto,
  getListFirstClassQueryKey,
  useListFirstClass,
} from "@pilates/api-contracts";

import { useStaffFetcher } from "../../staff-fetcher";

export const firstClassQueryKey = getListFirstClassQueryKey;

/** «Primera clase»; `items` and `month` are null until it is read. */
export function useFirstClass() {
  const fetcher = useStaffFetcher();
  const query = useListFirstClass({ fetcher, query: { refetchOnMount: "always" } });
  const list = query.data?.status === 200 ? query.data.data : null;
  const items: FirstClassItemDto[] | null = list === null ? null : [...list.missed, ...list.came];
  return { items, month: list?.month ?? null, query };
}
