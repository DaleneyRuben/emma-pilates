import type { StaffPayPeriodDtoPeriod } from "@pilates/api-contracts";

export type PayPeriod = StaffPayPeriodDtoPeriod;

// AFT-026 (follow-ups 339 and 339a): a Trainer is paid daily, weekly (Monday
// to Sunday), per quincena (1-15 / 16-end) or monthly; Mensual by default.
export const payPeriods = [
  "DAILY",
  "WEEKLY",
  "SEMIMONTHLY",
  "MONTHLY",
] as const satisfies readonly PayPeriod[];

export const defaultPayPeriod: PayPeriod = "MONTHLY";

export const payPeriodNames: Record<PayPeriod, string> = {
  DAILY: "Diario",
  WEEKLY: "Semanal",
  SEMIMONTHLY: "Quincenal",
  MONTHLY: "Mensual",
};

export const payPeriodOptions = payPeriods.map(
  (period) => [period, payPeriodNames[period]] as const,
);
