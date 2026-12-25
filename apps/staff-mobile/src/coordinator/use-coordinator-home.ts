import {
  getListContactAlertsQueryKey,
  getListDaysOffQueryKey,
  getListEquipmentIssuesQueryKey,
  getListRequestedFreezesQueryKey,
  getListSessionAvailabilityQueryKey,
  getListStaffInvoicesQueryKey,
  useListDaysOff,
  useListRequestedFreezes,
  useListSessionAvailability,
} from "@pilates/api-contracts";
import { boliviaCivilDate, civilDateRange } from "@pilates/mobile-core";

import { useOpenFaultsRead } from "../equipment-faults/use-open-fault-count";
import { usePendingInvoices } from "../invoices/invoices-screen";
import { readFailed } from "../query-reads";
import { useStaffFetcher } from "../staff-fetcher";
import { useCashBranches } from "../ui/branch-chips";
import { firstClassQueryKey } from "./first-class/use-first-class";
import { unfinishedPurchasesQueryKey } from "./unfinished-purchases/use-unfinished-purchases";

/** What the Coordinator's Inicio tiles count (E-K06); undefined until known. No money. */
export type CoordinatorHomeCounts = {
  /** One of the reads ended with no usable answer. */
  failed: boolean;
  freezes: number | undefined;
  daysOff: number | undefined;
  /** The pending request the «Días libres» tile opens; null with none. */
  firstDayOffId: string | null;
  faults: number | undefined;
  busiestFaultBranchId: string | null;
  classes: number | undefined;
  /** The Branch whose classes are counted, the tile's tag (her Horario's default). */
  branchName: string | null;
  invoices: number | undefined;
};

/** The queries Inicio refreshes on focus and on pull. */
export const coordinatorHomeQueryKeys = () => [
  getListContactAlertsQueryKey(),
  getListRequestedFreezesQueryKey(),
  getListDaysOffQueryKey(),
  getListEquipmentIssuesQueryKey(),
  getListSessionAvailabilityQueryKey(),
  getListStaffInvoicesQueryKey(),
  unfinishedPurchasesQueryKey(),
  firstClassQueryKey(),
];

/**
 * E-K06 tiles: the freezes and days off waiting for her decision, the open
 * faults, today's standing classes at her first Branch (the same query as her
 * Horario, so the cache is shared) and the invoices to upload. A tile whose
 * read fails has no count, as on the Administrator's Inicio.
 */
export function useCoordinatorHomeCounts(): CoordinatorHomeCounts {
  const fetcher = useStaffFetcher();
  const freezes = useListRequestedFreezes({ fetcher });
  const daysOff = useListDaysOff({ fetcher, query: { refetchOnMount: "always" } });
  const { faults, failed: faultsFailed } = useOpenFaultsRead();
  const invoices = usePendingInvoices();
  const { branch, isError: branchFailed } = useCashBranches();
  const { from, until } = civilDateRange(boliviaCivilDate(new Date()));
  const sessions = useListSessionAvailability(
    { branchId: branch?.id ?? "", from, until, limit: 100, includeCancelled: true },
    { fetcher, query: { enabled: branch !== null } },
  );
  const pendingDaysOff =
    daysOff.data?.status === 200
      ? daysOff.data.data.items.filter((item) => item.state === "pending")
      : undefined;
  const classes =
    sessions.data?.status === 200
      ? sessions.data.data.filter((session) => (session.cancellation ?? null) === null).length
      : undefined;
  return {
    failed:
      faultsFailed ||
      invoices.failed ||
      branchFailed ||
      [freezes, daysOff, sessions].some(readFailed),
    freezes: freezes.data?.status === 200 ? freezes.data.data.length : undefined,
    daysOff: pendingDaysOff?.length,
    firstDayOffId: pendingDaysOff?.[0]?.dayOffId ?? null,
    faults: faults?.count,
    busiestFaultBranchId: faults?.busiestBranchId ?? null,
    classes,
    branchName: branch?.name ?? null,
    invoices: invoices.count,
  };
}
