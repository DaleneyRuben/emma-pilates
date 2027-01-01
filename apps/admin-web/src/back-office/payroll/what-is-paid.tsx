import type { StaffPayRowDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { ChoiceChips } from "../../components/form/choice-chips";
import { bolivianosText } from "../../components/form/money-field";
import { InlineError } from "../../components/ui/inline-error";
import { Button } from "../../components/ui/button";
import { boliviaMonth, monthName } from "../../lib/bolivia-time";
import { formatBolivianos } from "../../lib/money";
import { formatPayPeriod, isWholeMonthPeriod } from "./pay-period-search";
import { staffPayQueryOptions } from "./staff-pay/staff-pay-queries";

const other = "other";

// «Sueldo de noviembre · Bs 3.400»; a shorter period says its own label,
// «Semana 7–13 dic · Bs 390».
const salaryLabel = ({ statement }: StaffPayRowDto): string => {
  const { evaluationId, periodStart, periodEnd, periodLabel } = statement;
  const monthly =
    (evaluationId ?? null) === null &&
    isWholeMonthPeriod(periodStart, periodEnd);
  const what = monthly
    ? `Sueldo de ${monthName(periodStart.slice(0, 7))}`
    : (periodLabel ?? formatPayPeriod(periodStart, periodEnd));
  return `${what} · ${formatBolivianos(statement.totalCentavos)}`;
};

/**
 * V12-3 A (owner, 2026-12-30): what a new payment pays. A salary she is owed
 * comes chosen, the oldest first, and fills the amount, so recording it
 * settles that salary instead of leaving it «Por pagar».
 */
export function useWhatIsPaid({
  staffMemberId,
  amount,
}: {
  /** Nobody yet, or a payment being corrected: nothing is asked. */
  staffMemberId: string | undefined;
  amount: { read: () => string; write: (text: string) => void };
}) {
  const asks = staffMemberId !== undefined && staffMemberId !== "";
  const pay = useQuery({
    ...staffPayQueryOptions(boliviaMonth()),
    enabled: asks,
  });
  const [picked, setPicked] = useState<{ of: string; what: string }>();
  const [tried, setTried] = useState<StaffPayRowDto>();
  const listed = asks
    ? (pay.data?.rows ?? []).filter(
        (row) =>
          row.standing === "to_pay" &&
          row.statement.staffMemberId === staffMemberId,
      )
    : [];
  // The one a save was tried on stays: paid meanwhile, by this save or by
  // somebody else, it leaves the list, and the next try would pay another.
  const gone =
    tried !== undefined &&
    tried.statement.staffMemberId === staffMemberId &&
    !listed.some((row) => row.statement.id === tried.statement.id);
  const owed = gone ? [tried, ...listed] : listed;
  const what =
    picked !== undefined && picked.of === staffMemberId
      ? picked.what
      : (owed[0]?.statement.id ?? other);
  const salary = owed.find((row) => row.statement.id === what);

  // The amount follows the salary chosen until somebody types another one.
  const filled = useRef<{ id: string; text: string } | null>(null);
  const salaryId = salary?.statement.id;
  const total = salary?.statement.totalCentavos;
  useEffect(() => {
    const last = filled.current;
    const untouched = last !== null && amount.read() === last.text;
    if (salaryId === undefined || total === undefined) {
      filled.current = null;
      if (untouched) amount.write("");
      return;
    }
    const text = bolivianosText(total);
    if (last?.id === salaryId && (last.text === text || !untouched)) return;
    filled.current = { id: salaryId, text };
    amount.write(text);
  });

  return {
    salary,
    /**
     * V03-04: the owed total while the amount is still the one filled here;
     * nothing to check once she typed another.
     */
    untouchedTotal: (): number | undefined =>
      salary !== undefined && amount.read() === filled.current?.text
        ? salary.statement.totalCentavos
        : undefined,
    /** Holds the salary being saved as the one chosen. */
    hold: () => {
      if (salary === undefined) return;
      setTried(salary);
      setPicked({ of: salary.statement.staffMemberId, what });
    },
    /** Whether she is owed a salary is not known yet. */
    unknown: asks && pay.data === undefined,
    question: !asks ? null : pay.isError && pay.data === undefined ? (
      <div className="flex flex-col items-start gap-2.5">
        <InlineError className="self-stretch">
          No pudimos cargar los sueldos.
        </InlineError>
        <Button size="sm" onClick={() => void pay.refetch()}>
          Reintentar
        </Button>
      </div>
    ) : owed.length === 0 ? null : (
      <ChoiceChips
        legend="¿Qué estás pagando?"
        showLegend
        name="whatIsPaid"
        value={what}
        options={[
          ...owed.map((row) => [row.statement.id, salaryLabel(row)] as const),
          [other, "Otro pago"] as const,
        ]}
        onChange={(chosen) => setPicked({ of: staffMemberId, what: chosen })}
        className="flex-wrap gap-2 [&>label]:flex-none"
      />
    ),
  };
}
