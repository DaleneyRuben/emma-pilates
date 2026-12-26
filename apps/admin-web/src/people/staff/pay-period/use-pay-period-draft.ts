import {
  changeStaffMemberPayPeriod,
  getGetStaffMemberPayPeriodQueryKey,
  getStaffMemberPayPeriod,
  type StaffPayPeriodDto,
} from "@pilates/api-contracts";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { adminFetch } from "../../../api/fetcher";
import { useRequest } from "../../../api/use-request";
import { isApiError } from "../../../api/problem";
import { boliviaToday } from "../../../lib/bolivia-time";
import { changeLine, changeOf } from "./pay-period-change";
import type { PayPeriod } from "./pay-period-options";

const payPeriodQueryOptions = (staffMemberId: string) =>
  queryOptions({
    queryKey: getGetStaffMemberPayPeriodQueryKey(staffMemberId),
    queryFn: async ({ signal }) =>
      (await getStaffMemberPayPeriod(staffMemberId, { signal }, adminFetch))
        .data as StaffPayPeriodDto,
  });

const failureMessage = (error: unknown): string =>
  isApiError(error) && error.code === "staff_pay_period_not_applicable"
    ? "Solo una instructora tiene período de pago."
    : "No pudimos guardar el período de pago. Inténtalo de nuevo.";

/**
 * AFT-026 (RW-personal-periodo): a Trainer's period is a draft of the
 * panel's form, saved by its one «Guardar cambios» only when another chip
 * was chosen, like her code (FIX-091). The chip shows a change still
 * waiting; choosing the period in force again withdraws it.
 */
export function usePayPeriodDraft(staffMemberId: string, trainer: boolean) {
  const queryClient = useQueryClient();
  const request = useRequest();
  const query = useQuery({
    ...payPeriodQueryOptions(staffMemberId),
    enabled: trainer,
  });
  const [chosen, setChosen] = useState<PayPeriod | null>(null);
  const [error, setError] = useState<string | null>(null);
  const data = query.data;
  const shown = data?.change?.period ?? data?.period;
  const value = chosen ?? shown;
  const changed = trainer && data !== undefined && value !== shown;

  // The waiting change as the API scheduled it, or what saving would do.
  const line =
    data === undefined || value === undefined || value === data.period
      ? null
      : changeLine(
          data.period,
          data.change !== null && data.change.period === value
            ? data.change
            : changeOf(
                data.period,
                value,
                boliviaToday(),
                data.change?.short ?? null,
              ),
        );

  /** Saves a new choice; false when refused (the reason shows). */
  const save = async (): Promise<boolean> => {
    if (!changed || value === undefined) return true;
    setError(null);
    try {
      const saved = (
        await request(() =>
          changeStaffMemberPayPeriod(
            staffMemberId,
            { period: value },
            undefined,
            adminFetch,
          ),
        )
      ).data as StaffPayPeriodDto;
      queryClient.setQueryData(
        getGetStaffMemberPayPeriodQueryKey(staffMemberId),
        saved,
      );
      setChosen(null);
      return true;
    } catch (failure) {
      setError(failureMessage(failure));
      return false;
    }
  };

  return {
    query,
    value,
    line,
    error,
    changed,
    save,
    choose: (period: PayPeriod) => {
      setChosen(period);
      setError(null);
    },
  };
}

export type PayPeriodDraft = ReturnType<typeof usePayPeriodDraft>;
