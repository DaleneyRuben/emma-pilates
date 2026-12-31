import type { StaffPayRowDto } from "@pilates/api-contracts";
import { formatListDate } from "@pilates/api-contracts";
import { isApiError } from "../../../api/problem";
import { backOfficeProblem } from "../../back-office-problems";
import {
  attendanceInReviewMessage,
  attendancePendingMessage,
} from "../attendance-pending-message";
import { salaryGone, salaryGoneMessage } from "../total-changed";

/** Why a salary could not be paid. */
export function payFailure(error: unknown, row: StaffPayRowDto): string {
  if (isApiError(error) && error.code === "pay_statement_month_open") {
    return `Todavía no se puede pagar: su sueldo se paga desde el ${formatListDate(row.statement.approvableOn)}.`;
  }
  if (isApiError(error) && error.code === "pay_statement_attendance_pending") {
    return attendancePendingMessage(
      row.statement.staffMemberName,
      row.role === "nutritionist",
    );
  }
  if (
    isApiError(error) &&
    error.code === "pay_statement_attendance_in_review"
  ) {
    return attendanceInReviewMessage;
  }
  // Review: another Administrator paid her first.
  if (isApiError(error) && error.code === "pay_statement_already_paid") {
    return "Este sueldo ya estaba pagado. Cierra y mira Pagados.";
  }
  if (salaryGone(error)) return salaryGoneMessage;
  return backOfficeProblem(error).message;
}
