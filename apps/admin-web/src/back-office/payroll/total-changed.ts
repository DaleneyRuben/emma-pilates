import { isApiError } from "../../api/problem";

/** V03-04: the salary is not the one on the screen any more; nothing was paid. */
export const totalChanged = (error: unknown): boolean =>
  isApiError(error) && error.code === "pay_statement_total_changed";

/** Nothing is left to pay of it: its only sale was voided. */
export const salaryGone = (error: unknown): boolean =>
  isApiError(error) && error.code === "pay_statement_not_found";

export const salaryGoneMessage =
  "Este sueldo ya no está por pagar. Cierra y mira la lista.";
