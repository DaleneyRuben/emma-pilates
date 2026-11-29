import {
  approvePayStatement,
  getGetStaffPayQueryKey,
  getStaffPay,
  type PayStatementApprovalDto,
  type StaffPayDto,
} from "@pilates/api-contracts";
import { queryOptions } from "@tanstack/react-query";
import { adminFetch } from "../../../api/fetcher";

// Owner, 2026-11-28: Sueldos › Personal, the Administrator's only.
export const staffPayQueryOptions = (month: string) =>
  queryOptions({
    queryKey: getGetStaffPayQueryKey({ month }),
    queryFn: async ({ signal }) =>
      (await getStaffPay({ month }, { signal }, adminFetch))
        .data as StaffPayDto,
  });

/** Every month of Sueldos › Personal, after a payment changes any. */
export const staffPayKeyPrefix = getGetStaffPayQueryKey().slice(0, 1);

/** Pays a statement with its receipt, the amount and the day chosen. */
export const payStatementRequest = (
  statementId: string,
  input: PayStatementApprovalDto,
) =>
  approvePayStatement(statementId, input, undefined, adminFetch).then(
    (response) => response.data,
  );
