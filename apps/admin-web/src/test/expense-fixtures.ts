import type {
  AdminExpenseCategoryDto,
  AdminExpenseDto,
  AdminExpensePageDto,
  PendingExpenseDto,
} from "@pilates/api-contracts";
import { http } from "msw";
import { centro } from "./booking-handlers";
import { apiUrl, jsonResponse } from "./msw";

export const expensesPath = "/api/v1/administrator/expenses";
export const expenseCategoriesPath = "/api/v1/administrator/expense-categories";

const category = (
  suffix: string,
  name: string,
  inUse: boolean,
): AdminExpenseCategoryDto => ({
  id: `8c000000-0000-5000-8000-0000000000${suffix}`,
  name,
  inUse,
});

export const cleaning = category("01", "Limpieza", false);
export const maintenance = category("02", "Mantenimiento", true);
export const repair = category("03", "Reparación", true);

export const expenseRow = (
  suffix: string,
  expenseCategory: AdminExpenseCategoryDto,
  amountCentavos: number,
  incurredOn: string,
  branchId = centro.id,
): AdminExpenseDto => ({
  id: `8e000000-0000-5000-8000-0000000000${suffix}`,
  branchId,
  expenseCategoryId: expenseCategory.id,
  expenseCategoryName: expenseCategory.name,
  amountCentavos,
  incurredOn,
  detail: null,
  voidedAt: null,
  voidedByName: null,
  voidReason: null,
});

export const repairSeptember = expenseRow("01", repair, 45_050, "2026-09-15");
export const maintenanceSeptember = expenseRow(
  "02",
  maintenance,
  120_000,
  "2026-09-02",
);

// Finding 104: the same Expense once «eliminado».
export const voidedRepair: AdminExpenseDto = {
  ...repairSeptember,
  voidedAt: "2026-11-18T18:30:00.000Z",
  voidedByName: "Paola Mendoza",
  voidReason: "Cargado dos veces",
};

export const expensePage = (
  items: AdminExpenseDto[],
  extra: Partial<AdminExpensePageDto> = {},
): AdminExpensePageDto => ({
  items,
  page: 1,
  pageSize: 20,
  totalItems: items.length,
  ...extra,
});

const repeatedPath = "/api/v1/administrator/recurring-expenses";
export const expenseMonthPath = `${repeatedPath}/month`;
export const pendingExpensesPath = `${repeatedPath}/pending`;
export const endRepeatedPath = `${repeatedPath}/:recurringExpenseId/end`;

export const rent = category("04", "Alquiler", true);
export const internet = category("05", "Internet", true);

/** One month of a repeated expense, still to pay. */
export const pendingRow = (
  suffix: string,
  expenseCategory: AdminExpenseCategoryDto,
  month: string,
  rest: Partial<PendingExpenseDto> = {},
): PendingExpenseDto => ({
  recurringExpenseId: `8f000000-0000-5000-8000-0000000000${suffix}`,
  month: `${month}-01`,
  expenseCategoryId: expenseCategory.id,
  expenseCategoryName: expenseCategory.name,
  detail: null,
  expectedCentavos: 650_000,
  previousMonth: null,
  ...rest,
});

// The selected Branch's month: its totals per category beside the table, a
// repeated Expense in the month it pays, and what is still to pay.
export const expenseMonthHandler = (
  byCategory: {
    category: AdminExpenseCategoryDto;
    totalCentavos: number;
  }[] = [],
  onRead: (params: URLSearchParams) => void = () => undefined,
  pending: () => PendingExpenseDto[] = () => [],
) =>
  http.get(apiUrl(expenseMonthPath), ({ request }) => {
    const params = new URL(request.url).searchParams;
    onRead(params);
    const toPay = pending();
    return jsonResponse({
      month: `${params.get("month")}-01`,
      pending: toPay,
      pendingCentavos: toPay.reduce(
        (sum, row) => sum + row.expectedCentavos,
        0,
      ),
      totalCentavos: byCategory.reduce(
        (sum, row) => sum + row.totalCentavos,
        0,
      ),
      byCategory: byCategory.map(({ category: row, totalCentavos }) => ({
        expenseCategoryId: row.id,
        expenseCategoryName: row.name,
        totalCentavos,
      })),
    });
  });

/** What a new Expense of a category could be paying. */
export const pendingExpensesHandler = (items: PendingExpenseDto[] = []) =>
  http.get(apiUrl(pendingExpensesPath), () => jsonResponse({ items }));

// AW15's list and AW14's Categoría choice read every Expense Category.
export const categoriesHandler = (
  categories: () => AdminExpenseCategoryDto[] = () => [
    cleaning,
    maintenance,
    repair,
  ],
) => http.get(apiUrl(expenseCategoriesPath), () => jsonResponse(categories()));
