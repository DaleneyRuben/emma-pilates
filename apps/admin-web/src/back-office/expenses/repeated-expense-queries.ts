import {
  endRepeatedExpense,
  getExpenseMonth,
  getGetExpenseMonthQueryKey,
  listPendingExpenses,
  type ExpenseMonthSummaryDto,
  type PendingExpenseDto,
  type PendingExpensesDto,
} from "@pilates/api-contracts";
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { adminFetch } from "../../api/fetcher";
import { refreshAfterExpense } from "../back-office-cache";

/** A Branch's month: what it paid, per category, and what it has to pay. */
export const expenseMonthQueryOptions = (branchId: string, month: string) => {
  const params = { branchId, month };
  return queryOptions({
    queryKey: getGetExpenseMonthQueryKey(params),
    queryFn: async ({ signal }) =>
      (await getExpenseMonth(params, { signal }, adminFetch))
        .data as ExpenseMonthSummaryDto,
  });
};

/** What a new Expense could be paying, asked for each time it is saved. */
export const pendingExpensesOf = async (
  branchId: string,
  expenseCategoryId: string,
): Promise<PendingExpenseDto[]> =>
  (
    (
      await listPendingExpenses(
        { branchId, expenseCategoryId },
        undefined,
        adminFetch,
      )
    ).data as PendingExpensesDto
  ).items;

// «Ya no se repite»: from that month on; what was paid stays.
export function useRepeatedExpenseEnd(branchId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (pending: PendingExpenseDto): Promise<void> => {
      await endRepeatedExpense(
        pending.recurringExpenseId,
        { month: pending.month.slice(0, 7) },
        undefined,
        adminFetch,
      );
    },
    onSuccess: () => refreshAfterExpense(queryClient, { branchId }),
    // Refused, the list on screen may be old: someone else changed it.
    onError: () => {
      void refreshAfterExpense(queryClient, { branchId });
    },
  });
}
