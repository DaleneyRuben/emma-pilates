import {
  getGetStaffMemberSalariesQueryKey,
  getStaffMemberSalaries,
  setStaffMemberSalary,
  type StaffSalariesDto,
} from "@pilates/api-contracts";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { adminFetch } from "../../../api/fetcher";
import { useRequest } from "../../../api/use-request";
import { isApiError } from "../../../api/problem";
import { addMonths, boliviaMonth } from "../../../lib/bolivia-time";
import { parseBolivianos } from "../../../lib/money";
import { staffPayKeyPrefix } from "../../../back-office/payroll/staff-pay/staff-pay-queries";
import type { StaffRole } from "../../people-search";

/** The Roles whose pay the Administrator sets here (owner, 2026-11-28). */
export const salaryRoles: readonly StaffRole[] = [
  "assistant",
  "coordinator",
  "nutritionist",
];

const salariesQueryOptions = (staffMemberId: string) =>
  queryOptions({
    queryKey: getGetStaffMemberSalariesQueryKey(staffMemberId),
    queryFn: async ({ signal }) =>
      (await getStaffMemberSalaries(staffMemberId, { signal }, adminFetch))
        .data as StaffSalariesDto,
  });

const refusals: Record<string, string> = {
  staff_salary_month_past: "Elige este mes o uno posterior.",
  staff_salary_not_applicable: "Este rol no tiene sueldo en el sistema.",
};

const failureMessage = (error: unknown): string =>
  (isApiError(error) ? refusals[error.code] : undefined) ??
  "No pudimos guardar el sueldo. Inténtalo de nuevo.";

/**
 * Owner, 2026-11-28 (RW-personal-sueldo*): a new salary is a draft of the
 * panel's form, saved by its one «Guardar cambios» only when an amount was
 * typed, like a Trainer's code (FIX-091). It starts next month, or this
 * one while she has no salary yet: the first month with evaluations, if any
 * is past (V12-5).
 */
export function useStaffSalaryDraft(staffMemberId: string, role: StaffRole) {
  const applies = salaryRoles.includes(role);
  const queryClient = useQueryClient();
  const request = useRequest();
  const query = useQuery({
    ...salariesQueryOptions(staffMemberId),
    enabled: applies,
  });
  const current = boliviaMonth();
  const [amount, setAmount] = useState("");
  const [chosenFrom, setFrom] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const from =
    chosenFrom ??
    (query.data?.history.length === 0
      ? (query.data.owedSince ?? current)
      : addMonths(current, 1));
  const changed = applies && query.data !== undefined && amount.trim() !== "";

  /** Saves a typed salary; false when refused (the reason shows). */
  const save = async (): Promise<boolean> => {
    if (!changed) return true;
    setError(null);
    const amountCentavos = parseBolivianos(amount);
    if (amountCentavos === null || amountCentavos < 1) {
      setError("Escribe un monto mayor a cero, como 2.800,00.");
      return false;
    }
    try {
      await request(() =>
        setStaffMemberSalary(
          staffMemberId,
          { amountCentavos, effectiveFrom: from },
          undefined,
          adminFetch,
        ),
      );
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: getGetStaffMemberSalariesQueryKey(staffMemberId),
        }),
        // What Sueldos says she is owed follows her amount.
        queryClient.invalidateQueries({ queryKey: staffPayKeyPrefix }),
      ]);
      setAmount("");
      return true;
    } catch (failure) {
      setError(failureMessage(failure));
      return false;
    }
  };

  return {
    applies,
    query,
    current,
    amount,
    from,
    error,
    changed,
    save,
    changeAmount: (text: string) => {
      setAmount(text);
      setError(null);
    },
    changeFrom: (month: string) => {
      setFrom(month);
      setError(null);
    },
  };
}

export type StaffSalaryDraft = ReturnType<typeof useStaffSalaryDraft>;
