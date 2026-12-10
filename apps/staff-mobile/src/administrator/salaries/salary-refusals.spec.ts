import { approvalRefusal } from "./salary-refusals";

// E-D32l–l5: why marking a salary paid was refused, in her words.
describe("approvalRefusal", () => {
  it("says each refusal the boards draw", () => {
    expect(approvalRefusal("pay_statement_already_paid", "Sofía Mercado")).toBe(
      "Este sueldo ya estaba pagado.",
    );
    expect(approvalRefusal("pay_statement_month_open", "Sofía Mercado")).toBe(
      "Este sueldo todavía no se puede pagar: su mes sigue abierto.",
    );
    expect(approvalRefusal("date_in_future", "Sofía Mercado")).toBe(
      "El pago no puede tener una fecha futura.",
    );
    expect(approvalRefusal("invalid_back_office_value", "Sofía Mercado")).toBe(
      "Revisa el monto y la fecha del pago.",
    );
  });

  // BE-GAPS (#445) and the review gate: attendance still open blocks paying.
  it("names what blocks a trainer's salary while attendance is open", () => {
    expect(approvalRefusal("pay_statement_attendance_pending", "Daniela Ortiz")).toBe(
      "Falta que Daniela tome asistencia de una clase. Podrás pagar este sueldo cuando la tome.",
    );
    expect(approvalRefusal("pay_statement_attendance_in_review", "Daniela Ortiz")).toBe(
      "Resuelve las asistencias en revisión antes de pagar este sueldo.",
    );
  });

  it("falls back to a retry for anything else", () => {
    expect(approvalRefusal(null, "Sofía Mercado")).toBe(
      "No pudimos marcarlo como pagado. Inténtalo de nuevo.",
    );
    expect(approvalRefusal("something_new", "Sofía Mercado")).toBe(
      "No pudimos marcarlo como pagado. Inténtalo de nuevo.",
    );
  });
});
