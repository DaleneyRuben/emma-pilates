import type { IncomeReportDto } from "@pilates/api-contracts";
import type { AccountantRow } from "../components/ui/accountant-detail";
import { formatBolivianos } from "../lib/money";

/**
 * 9F: what the cards leave out, for the accountant. How much came from Plans
 * and from Evaluations; beside one Branch, also the change against the month
 * before.
 */
export function incomeRows(
  income: IncomeReportDto,
  branchName: string | undefined,
  change: string | null,
): AccountantRow[] {
  const counted =
    branchName === undefined
      ? "Pagos confirmados en estas fechas."
      : `Pagos en efectivo cobrados en ${branchName}.`;
  return [
    ...(branchName === undefined || change === null
      ? []
      : [
          {
            name: "Entró",
            figure: formatBolivianos(income.totalCentavos),
            note: change,
          },
        ]),
    {
      name: "Planes vendidos",
      figure: formatBolivianos(income.byKind.plan),
      note: counted,
    },
    {
      name: "Evaluaciones",
      figure: formatBolivianos(income.byKind.evaluation),
      note: counted,
    },
  ];
}
