import type { StaffSalariesDto, StaffSalaryDto } from "@pilates/api-contracts";
import { addMonths, formatMonth } from "../../../lib/bolivia-time";

const shortMonths = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

const monthOnly = (month: string) =>
  shortMonths[Number(month.slice(5, 7)) - 1] ?? "";

/** «nov 2026», as RW-personal-sueldo writes a month. */
export const shortMonth = (month: string): string =>
  `${monthOnly(month)} ${month.slice(0, 4)}`;

/** «Diciembre de 2026», as the «Desde» picker names a month. */
export const longMonth = (month: string): string => {
  const text = formatMonth(month);
  return text.charAt(0).toLocaleUpperCase("es") + text.slice(1);
};

/** «desde nov 2026» or «ago – oct 2026»: the months an amount paid. */
export function salarySpan(salary: StaffSalaryDto): string {
  if (salary.effectiveUntil === null) {
    return `desde ${shortMonth(salary.effectiveFrom)}`;
  }
  const last = addMonths(salary.effectiveUntil, -1);
  if (last === salary.effectiveFrom) return shortMonth(last);
  return last.slice(0, 4) === salary.effectiveFrom.slice(0, 4)
    ? `${monthOnly(salary.effectiveFrom)} – ${shortMonth(last)}`
    : `${shortMonth(salary.effectiveFrom)} – ${shortMonth(last)}`;
}

/**
 * The months «Desde» offers: this one and the next twelve, after those since
 * `owedSince` that no amount pays yet (V12-5).
 */
export const fromMonths = (
  current: string,
  { owedSince, history }: Pick<StaffSalariesDto, "owedSince" | "history">,
): string[] => {
  const months = Array.from({ length: 13 }, (_, index) =>
    addMonths(current, index),
  );
  const owed: string[] = [];
  for (
    let month = owedSince ?? current;
    month < current && salaryOn(history, month) === undefined;
    month = addMonths(month, 1)
  ) {
    owed.push(month);
  }
  return [...owed, ...months];
};

/** The amount paying `month`: the newest one that started by then. */
export const salaryOn = (
  history: StaffSalaryDto[],
  month: string,
): StaffSalaryDto | undefined =>
  history.find((salary) => salary.effectiveFrom <= month);
