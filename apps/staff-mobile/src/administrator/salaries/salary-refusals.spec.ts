import { approvalRefusal } from "./salary-refusals";

// E-D32l–l5: why marking a salary paid was refused, in her words.
describe("approvalRefusal", () => {
  it("says each refusal the boards draw", () => {
    expect(approvalRefusal("pay_statement_already_paid", "Sofía Mercado", "nutritionist")).toBe(
      "Este sueldo ya estaba pagado.",
    );
    expect(approvalRefusal("pay_statement_month_open", "Sofía Mercado", "nutritionist")).toBe(
      "Este sueldo todavía no se puede pagar: su mes sigue abierto.",
    );
    expect(approvalRefusal("date_in_future", "Sofía Mercado", "nutritionist")).toBe(
      "El pago no puede tener una fecha futura.",
    );
    expect(approvalRefusal("invalid_back_office_value", "Sofía Mercado", "nutritionist")).toBe(
      "Revisa el monto y la fecha del pago.",
    );
  });

  // BE-GAPS (#445) and the review gate: attendance still open blocks paying.
  it("names what blocks a trainer's salary while attendance is open", () => {
    expect(approvalRefusal("pay_statement_attendance_pending", "Daniela Ortiz", "trainer")).toBe(
      "Daniela tiene clases sin asistencia. Podrás pagar este sueldo cuando la tome.",
    );
    expect(approvalRefusal("pay_statement_attendance_in_review", "Daniela Ortiz", "trainer")).toBe(
      "Resuelve las asistencias en revisión antes de pagar este sueldo.",
    );
  });

  // BE-NUTRI-PAY: a Nutritionist's unmarked evaluations block it too.
  it("names what blocks a nutritionist's salary while evaluations are unmarked", () => {
    expect(
      approvalRefusal("pay_statement_attendance_pending", "Sofía Mercado", "nutritionist"),
    ).toBe("Sofía tiene evaluaciones sin marcar. Podrás pagar este sueldo cuando las marque.");
  });

  it("falls back to a retry for anything else", () => {
    expect(approvalRefusal(null, "Sofía Mercado", "nutritionist")).toBe(
      "No pudimos marcarlo como pagado. Inténtalo de nuevo.",
    );
    expect(approvalRefusal("something_new", "Sofía Mercado", "nutritionist")).toBe(
      "No pudimos marcarlo como pagado. Inténtalo de nuevo.",
    );
  });
});
