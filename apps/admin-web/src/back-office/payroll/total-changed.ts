import { isApiError } from "../../api/problem";

/** V03-04: the salary is not the one on the screen any more; nothing was paid. */
export const totalChanged = (error: unknown): boolean =>
  isApiError(error) && error.code === "pay_statement_total_changed";
