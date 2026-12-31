import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { branchSuppliesQueryOptions } from "../back-office/supplies/supply-queries";
import { peopleIn } from "../back-office/payroll/staff-pay/staff-pay-format";
import { staffPayQueryOptions } from "../back-office/payroll/staff-pay/staff-pay-queries";
import { feedbackTableQueryOptions } from "../feedback/feedback-queries";
import { requestedFreezesQueryOptions } from "../oversight/freezes/freeze-queries";
import {
  contactCountOf,
  useContactLists,
} from "../people/contact-alerts/use-contact-count";
import { pendingPaymentCountsQueryOptions } from "../payments/payment-queries";
import type { PendingCounts } from "./home-pending";

/**
 * What waits on Inicio, from the reads the tabs already make. The
 * Coordinator also reads freezes, new comments and low stock (ADR-0108),
 * never payments or pay. A read that fails counts nothing and is named in
 * `failure`, so Inicio never says nothing waits without knowing it (6-09).
 */
export function usePendingCounts({
  seesMoney,
  branchId,
  month,
}: {
  seesMoney: boolean;
  branchId: string | undefined;
  month: string;
}): {
  counts: PendingCounts;
  /** New receipts that only the Staff app reviews; they are no tile. */
  receiptsInApp: number;
  loading: boolean;
  /** The first read that never answered, and how to ask for them again. */
  failure: { error: unknown; retry: () => void } | undefined;
} {
  const payments = useQuery({
    ...pendingPaymentCountsQueryOptions(),
    enabled: seesMoney,
  });
  const freezes = useQuery(requestedFreezesQueryOptions());
  const contactLists = useContactLists();
  const feedback = useQuery(
    feedbackTableQueryOptions({
      page: 1,
      pageSize: 20,
      status: "all",
      app: "all",
    }),
  );
  const lowStock = useQuery({
    ...branchSuppliesQueryOptions(branchId ?? ""),
    select: (page) => page.lowStockCount,
    enabled: branchId !== undefined,
    // A Branch switch keeps the previous count until the new one arrives,
    // so Inicio keeps its cards instead of going back to the logo.
    placeholderData: keepPreviousData,
  });
  // 6-01: Sueldos' own month, which also brings a closed month still unpaid.
  const salaries = useQuery({
    ...staffPayQueryOptions(month),
    enabled: seesMoney,
  });

  const reads = [
    payments,
    freezes,
    ...contactLists,
    feedback,
    lowStock,
    salaries,
  ];
  const failed = reads.filter(
    (query) => query.isError && query.data === undefined,
  );
  const [first] = failed;

  return {
    // WEB-045: until every read Inicio counts has answered (or failed), it
    // cannot say «Todo al día»; it shows the branded loading state instead.
    // A paused read (offline) still counts as loading; a disabled one does
    // not.
    loading: reads.some(
      (query) => query.isPending && query.fetchStatus !== "idle",
    ),
    failure:
      first === undefined
        ? undefined
        : {
            error: first.error,
            retry: () => failed.forEach((query) => void query.refetch()),
          },
    receiptsInApp: payments.data?.receiptsInApp ?? 0,
    counts: {
      payments: payments.data?.toReview ?? 0,
      freezes: freezes.data?.totalItems ?? 0,
      contactAlerts: contactCountOf(contactLists),
      feedback: feedback.data?.newCount ?? 0,
      lowStock: lowStock.data ?? 0,
      statements: peopleIn(
        salaries.data?.rows.filter((row) => row.standing === "to_pay") ?? [],
      ),
    },
  };
}
