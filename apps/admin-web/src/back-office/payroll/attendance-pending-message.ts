const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/**
 * 3-A6-02: the API refuses to pay with `pay_statement_attendance_in_review`
 * until the Administrator answers it. The Staff app's words.
 */
export const attendanceInReviewMessage =
  "Resuelve las asistencias en revisión antes de pagar este sueldo.";

/**
 * BE-GAPS and BE-NUTRI-PAY: the API refuses approval with
 * `pay_statement_attendance_pending` while a Trainer has classes without
 * attendance or a Nutritionist has evaluations she has not marked.
 */
export function attendancePendingMessage(
  name: string,
  isNutritionist: boolean,
): string {
  return isNutritionist
    ? `${firstName(name)} tiene evaluaciones sin marcar. Vuelve a calcular cuando las marque.`
    : `${firstName(name)} tiene clases sin asistencia. Vuelve a calcular cuando la tome.`;
}
