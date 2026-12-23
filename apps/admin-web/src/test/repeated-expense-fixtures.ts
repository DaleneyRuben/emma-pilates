import type {
  AdminExpenseDto,
  PendingExpenseDto,
} from "@pilates/api-contracts";
import { http } from "msw";
import {
  addMonths,
  boliviaMonth,
  boliviaToday,
  monthName,
} from "../lib/bolivia-time";
import {
  categoriesHandler,
  cleaning,
  expenseMonthHandler,
  expensePage,
  expenseRow,
  expensesPath,
  internet,
  pendingRow,
  rent,
} from "./expense-fixtures";
import { screen } from "@testing-library/react";
import { apiUrl, jsonResponse } from "./msw";
import { signedInHandlers } from "./session-handlers";

export const current = boliviaMonth();
export const next = addMonths(current, 1);
export const previous = addMonths(current, -1);
export const today = boliviaToday();
export const rentDue = (month: string, rest: Partial<PendingExpenseDto> = {}) =>
  pendingRow("01", rent, month, {
    detail: "Local de Centro",
    previousMonth: `${addMonths(month, -1)}-01`,
    ...rest,
  });
export const internetDue = (month: string) =>
  pendingRow("02", internet, month, {
    expectedCentavos: 25_000,
    previousMonth: `${addMonths(month, -1)}-01`,
  });
export const cleaningRow = expenseRow("01", cleaning, 12_050, `${current}-01`);

export const sent: unknown[] = [];
export const recording = (answer: Partial<AdminExpenseDto> = {}) =>
  http.post(apiUrl(expensesPath), async ({ request }) => {
    sent.push(await request.json());
    return jsonResponse(
      { ...expenseRow("09", rent, 680_000, today), ...answer },
      201,
    );
  });
export const page = (
  rows: AdminExpenseDto[],
  pending: () => PendingExpenseDto[],
) => [
  ...signedInHandlers(),
  categoriesHandler(() => [cleaning, internet, rent]),
  http.get(apiUrl(expensesPath), () => jsonResponse(expensePage(rows))),
  expenseMonthHandler([], undefined, pending),
];
export const toPay = (month: string) =>
  screen.findByRole("region", { name: `Por pagar en ${monthName(month)}` });
