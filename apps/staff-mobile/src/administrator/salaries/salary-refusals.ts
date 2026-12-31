import type { StaffPayRowDto } from "@pilates/api-contracts";

import { firstName } from "./salary-format";

const failed = "No pudimos marcarlo como pagado. Inténtalo de nuevo.";

// The approval's refusals (RFC 9457 codes), in her words (E-D32l–l5).
const refusals: Record<string, string> = {
  salary_receipt_required: "Adjunta el comprobante para marcarlo como pagado.",
  date_in_future: "El pago no puede tener una fecha futura.",
  invalid_back_office_value: "Revisa el monto y la fecha del pago.",
  pay_statement_month_open: "Este sueldo todavía no se puede pagar: su mes sigue abierto.",
  pay_statement_already_paid: "Este sueldo ya estaba pagado.",
  pay_statement_not_found: "Este sueldo ya no está por pagar.",
  // Not drawn: a class in review blocks paying her (E-D31's notice says it first).
  pay_statement_attendance_in_review:
    "Resuelve las asistencias en revisión antes de pagar este sueldo.",
};

/**
 * Why «Marcar como pagado» was refused. BE-GAPS (#445): a class still waiting
 * for the Trainer's attendance pays Bs 0 and blocks the approval until she
 * saves it; a fresh statement then pays it. Worded per Role.
 */
export function approvalRefusal(
  code: string | null,
  staffMemberName: string,
  role: StaffPayRowDto["role"],
): string {
  if (code === "pay_statement_attendance_pending") {
    // BE-NUTRI-PAY: a Nutritionist's unmarked evaluations hold it the same way.
    return role === "nutritionist"
      ? `${firstName(staffMemberName)} tiene evaluaciones sin marcar. Podrás pagar este sueldo cuando las marque.`
      : `${firstName(staffMemberName)} tiene clases sin asistencia. Podrás pagar este sueldo cuando la tome.`;
  }
  return (code === null ? undefined : refusals[code]) ?? failed;
}
