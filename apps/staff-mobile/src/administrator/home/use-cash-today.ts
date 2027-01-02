import {
  formatMoney,
  getGetTodayCashCloseQueryKey,
  getTodayCashClose,
  type CashTodayDto,
} from "@pilates/api-contracts";
import { useQueries } from "@tanstack/react-query";

import { readFailed } from "../../query-reads";
import { useStaffFetcher } from "../../staff-fetcher";
import { useCashBranches } from "../../ui/branch-chips";
import type { BoxState } from "./home-box";

/** Today's cash of every Branch, summed for E-D01's «Caja de hoy». */
export type CashToday = {
  /** What the closed Branches counted. */
  countedCentavos: number;
  /** Closed Branches whose count differs from what was expected. */
  differingCount: number;
  /** Counted minus expected, over the closed Branches. */
  differenceCentavos: number;
  /** The cash every Branch expects today. */
  expectedCentavos: number;
  open: boolean;
};

/**
 * E-D01's «Caja de hoy»: the cash every Branch expects today, whether one is
 * still open, and once all closed what they counted (decision 5.10).
 * Undefined until every Branch has answered.
 */
export function useCashToday(): { cash: CashToday | undefined; failed: boolean } {
  const fetcher = useStaffFetcher();
  const { isError, options } = useCashBranches();
  const days = useQueries({
    queries: options.map((branch) => ({
      queryKey: getGetTodayCashCloseQueryKey({ branchId: branch.id }),
      queryFn: async ({ signal }: { signal: AbortSignal }) =>
        getTodayCashClose({ branchId: branch.id }, { signal }, fetcher),
    })),
  });
  const loaded = days.map((day) =>
    day.data?.status === 200 ? (day.data.data as CashTodayDto) : null,
  );
  if (options.length === 0 || loaded.some((day) => day === null)) {
    return { cash: undefined, failed: isError || days.some(readFailed) };
  }
  const all = loaded as CashTodayDto[];
  const closes = all.flatMap((day) => (day.close === null ? [] : [day.close]));
  const cash = {
    countedCentavos: closes.reduce((sum, close) => sum + close.countedCentavos, 0),
    differingCount: closes.filter((close) => close.differenceCentavos !== 0).length,
    differenceCentavos: closes.reduce((sum, close) => sum + close.differenceCentavos, 0),
    expectedCentavos: all.reduce((sum, day) => sum + day.expectedCentavos, 0),
    open: closes.length < all.length,
  };
  return { cash, failed: days.some(readFailed) };
}

const branchCount = (count: number) =>
  count === 1 ? "1\u00a0sucursal" : `${count}\u00a0sucursales`;

/**
 * The box's words (8D): the expected cash until every Branch closes, then
 * «Cuadra», or the counted cash with the difference in red («Faltan Bs 20»),
 * which a tablet follows with how many Branches differ (E-D01fT).
 */
export function cashBox(cash: CashToday | undefined, tablet: boolean): BoxState {
  if (cash === undefined) return { kind: "unknown" };
  if (cash.open) {
    return {
      figure: formatMoney(cash.expectedCentavos),
      kind: "waiting",
      sub: "Esperado · sin cerrar",
    };
  }
  if (cash.differingCount === 0) return { kind: "calm", words: "Cuadra" };
  const net = cash.differenceCentavos;
  const difference =
    net < 0
      ? `Faltan ${formatMoney(-net)}`
      : net > 0
        ? `Sobran ${formatMoney(net)}`
        : // Branches whose differences cancel out still differ.
          "Con diferencia";
  return {
    figure: formatMoney(cash.countedCentavos),
    kind: "waiting",
    sub: tablet ? `${difference} · ${branchCount(cash.differingCount)}` : difference,
    urgent: true,
  };
}
