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
import { unknownFigure } from "../../ui/home-tile";

/** Today's cash of every Branch, summed for E-D01's «Caja de hoy». */
export type CashToday = {
  /** Branches closed today. */
  closedCount: number;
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
    closedCount: closes.length,
    countedCentavos: closes.reduce((sum, close) => sum + close.countedCentavos, 0),
    differingCount: closes.filter((close) => close.differenceCentavos !== 0).length,
    differenceCentavos: closes.reduce((sum, close) => sum + close.differenceCentavos, 0),
    expectedCentavos: all.reduce((sum, day) => sum + day.expectedCentavos, 0),
    open: closes.length < all.length,
  };
  return { cash, failed: days.some(readFailed) };
}

const branchCount = (count: number) => (count === 1 ? "1 sucursal" : `${count} sucursales`);

/**
 * The tile's words (decision 5.10): «Sin cerrar» over the expected cash with
 * «Esperado»; once all closed, the counted cash with «Cuadra ✓» and «Contado ·
 * 2 sucursales», or the difference as the tag («Faltan Bs 20», E-D01f), which
 * the tablet explains as «1 sucursal con diferencia» (E-D01fT).
 */
export function cashTile(
  cash: CashToday | undefined,
  tablet: boolean,
): { figure: string; pill?: string; pillTone?: "destructivo"; sub?: string } {
  if (cash === undefined) return { figure: unknownFigure };
  if (cash.open) {
    return { figure: formatMoney(cash.expectedCentavos), pill: "Sin cerrar", sub: "Esperado" };
  }
  const figure = formatMoney(cash.countedCentavos);
  if (cash.differingCount === 0) {
    return { figure, pill: "Cuadra ✓", sub: `Contado · ${branchCount(cash.closedCount)}` };
  }
  const net = cash.differenceCentavos;
  const pill =
    net < 0
      ? `Faltan ${formatMoney(-net)}`
      : net > 0
        ? `Sobran ${formatMoney(net)}`
        : // Branches whose differences cancel out still differ.
          "Con diferencia";
  // E-D01f: a difference is a solid Destructivo tag.
  return tablet
    ? {
        figure,
        pill,
        pillTone: "destructivo",
        sub: `${branchCount(cash.differingCount)} con diferencia`,
      }
    : { figure, pill, pillTone: "destructivo" };
}
