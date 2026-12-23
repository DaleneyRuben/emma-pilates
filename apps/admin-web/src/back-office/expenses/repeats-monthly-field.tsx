import type { AdminExpenseDto } from "@pilates/api-contracts";
import { useController, useWatch } from "react-hook-form";
import { parseCivilDate } from "../../components/form/civil-date";
import { OptionBox } from "../../components/form/option-box";
import { addMonths, boliviaToday, monthName } from "../../lib/bolivia-time";

/**
 * «Se repite cada mes» (owner, 2026-12-23), with the month it starts or stops
 * counting: the one after the month this Expense pays.
 */
export function RepeatsMonthlyField({
  expense,
}: {
  expense: AdminExpenseDto | undefined;
}) {
  const { field } = useController<{ repeatsMonthly: boolean }>({
    name: "repeatsMonthly",
  });
  const date = parseCivilDate(
    useWatch<{ date: string }>({ name: "date" }) ?? "",
  );
  const pays = expense?.recurringMonth ?? date ?? boliviaToday();
  const next = monthName(addMonths(pays.slice(0, 7), 1));
  return (
    <OptionBox
      type="checkbox"
      checked={field.value}
      onChange={field.onChange}
      note={
        !field.value
          ? undefined
          : expense?.repeatsMonthly
            ? `Si la quitas, deja de contar desde ${date === expense.incurredOn ? next : "el mes siguiente"}.`
            : `Desde ${next} lo contamos aunque no lo hayas pagado.`
      }
    >
      Se repite cada mes
    </OptionBox>
  );
}
