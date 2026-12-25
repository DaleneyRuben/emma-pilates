import type { ExpenseReportDto, IncomeReportDto } from "@pilates/api-contracts";
import { MoneyCard, moneyCardsClass } from "../components/ui/money-card";
import { formatBolivianos, formatSignedBolivianos } from "../lib/money";

/** What came in, in a sentence; a Branch counts only its cash. */
const incomeLines = (
  income: IncomeReportDto,
  branchName: string | undefined,
  change: string | null,
): string[] => {
  if (income.totalCentavos === 0) return ["Sin pagos en estas fechas."];
  const method =
    branchName === undefined
      ? `Efectivo ${formatBolivianos(income.byMethod.cash)} · QR ${formatBolivianos(income.byMethod.transfer)}`
      : `Pagos en efectivo cobrados en ${branchName}.`;
  // Beside one Branch the change is in the accountant's detail (9F).
  return change === null || branchName !== undefined
    ? [method]
    : [change, method];
};

const expenseLine = (
  { totalCentavos }: ExpenseReportDto,
  branchName: string | undefined,
): string =>
  totalCentavos === 0
    ? "Sin gastos en estas fechas."
    : branchName === undefined
      ? "Sueldos y gastos pagados en estas fechas."
      : `Gastos registrados en ${branchName}.`;

/**
 * AW16's three figures (9F), Entró, Salió and Quedó, each with what it
 * counts for the chosen scope (CONTEXT-MAP: only cash income and a Branch's
 * Expenses count for a Branch). All three go by the date the money moved.
 */
export function ReportTiles({
  income,
  expenses,
  branchName,
  change,
}: {
  income: IncomeReportDto;
  expenses: ExpenseReportDto;
  branchName: string | undefined;
  /** «13 % más que en octubre.», only when the range is one month. */
  change: string | null;
}) {
  const still = income.totalCentavos === 0 && expenses.totalCentavos === 0;
  return (
    <div className={moneyCardsClass}>
      <MoneyCard
        lead
        label="Entró"
        figure={formatBolivianos(income.totalCentavos)}
      >
        {incomeLines(income, branchName, change).map((line) => (
          <p key={line}>{line}</p>
        ))}
      </MoneyCard>
      <MoneyCard
        label="Salió"
        figure={formatBolivianos(expenses.totalCentavos)}
      >
        <p>{expenseLine(expenses, branchName)}</p>
      </MoneyCard>
      <MoneyCard
        label="Quedó"
        figure={formatSignedBolivianos(
          income.totalCentavos - expenses.totalCentavos,
        )}
      >
        {still ? undefined : (
          <p>
            {branchName === undefined
              ? "Falta descontar el impuesto y lo que aún no pagaste."
              : "Lo que entró menos lo que salió."}
          </p>
        )}
      </MoneyCard>
    </div>
  );
}
