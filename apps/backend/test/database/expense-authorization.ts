import type { MatrixRow } from './authorization-matrix';

const uuid = '00000000-0000-4000-8000-000000000000';
const administratorOnly = (extra: Partial<MatrixRow> = {}): MatrixRow => ({
  administrator: 'allow',
  coordinator: 'deny',
  ...extra,
});

// Expenses and their categories are the Administrator's money. Kept beside
// the matrix because that file is already at the size limit.
export const expenseAuthorizationRows = (): Record<string, MatrixRow> => ({
  'GET /api/v1/administrator/expense-categories': administratorOnly(),
  'POST /api/v1/administrator/expense-categories': administratorOnly(),
  'DELETE /api/v1/administrator/expense-categories/{expenseCategoryId}':
    administratorOnly(),
  'GET /api/v1/administrator/expenses': administratorOnly(),
  // `pays` and `repeatsMonthly` are never sent together.
  'POST /api/v1/administrator/expenses': administratorOnly({
    body: {
      branchId: uuid,
      expenseCategoryId: uuid,
      amountCentavos: 1,
      incurredOn: '2026-01-01',
    },
  }),
  'PUT /api/v1/administrator/expenses/{expenseId}': administratorOnly(),
  // Finding 104: «Eliminar gasto» voids it.
  'POST /api/v1/administrator/expenses/{expenseId}/void': administratorOnly(),
  // «Se repite cada mes»: what Gastos still has to pay.
  'GET /api/v1/administrator/recurring-expenses/month': administratorOnly(),
  'GET /api/v1/administrator/recurring-expenses/pending': administratorOnly(),
  'POST /api/v1/administrator/recurring-expenses/{recurringExpenseId}/end':
    administratorOnly(),
});
