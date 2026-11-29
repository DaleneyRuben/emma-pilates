import { getGetStaffPayQueryKey, useGetStaffPay } from "@pilates/api-contracts";
import { boliviaCivilDate } from "@pilates/mobile-core";

import { useStaffFetcher } from "../../staff-fetcher";

/**
 * Sueldos reads the current Bolivia month: what is unpaid from any earlier
 * period comes with it, and «Pagado» is what was paid this month.
 */
export const staffPayParams = () => ({ month: boliviaCivilDate(new Date()).slice(0, 7) });

/** Every staff-pay month, for refreshing and after paying. */
export const staffPayQueryKey = () => getGetStaffPayQueryKey();

/** E-D31: the staff pay of the current month, for the Administrator. */
export function useStaffPay() {
  const fetcher = useStaffFetcher();
  return useGetStaffPay(staffPayParams(), { fetcher, query: { refetchOnMount: "always" } });
}
