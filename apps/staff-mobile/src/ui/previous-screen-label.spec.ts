import { previousScreenLabel, rootScreenLabel } from "./previous-screen-label";

const stack = (...names: string[]) => ({
  index: names.length - 1,
  routes: names.map((name) => ({ name })),
});

// Audit E7 (rule 1): a back control names the screen it returns to.
describe("previousScreenLabel", () => {
  it.each([
    // E-D02: the Administrator's home is «Inicio». Tester OBS12: Confirmar
    // pago names the screen it returns to as that screen reads, «Pagos».
    [["Payments", "PendingPayments"], "Inicio"],
    [["Payments", "PendingPayments", "ReviewPayment"], "Pagos"],
    // Tester NEW-B: Clases and QR de cobro go back to «Pagar sueldo».
    [["Payments", "Salaries", "PaySalary", "SalaryLines"], "Pagar sueldo"],
    [["Payments", "Salaries", "PaySalary", "SalaryPayoutQr"], "Pagar sueldo"],
    // E-K01: «Para contactar» opens from the Coordinator's Inicio.
    [["CoordinatorHome", "ContactList"], "Inicio"],
    [["Payments", "AttendanceReviews", "AttendanceReview"], "Asistencia por revisar"],
    [["Profile", "Notifications"], "Perfil"],
    // E-M12a: the statement is «Tu pago», never «Liquidación» (decision 1.4).
    [["MyPay", "PayStatement", "PayGroup"], "Tu pago"],
    [["Availability", "AvailabilityBlockForm"], "Mi disponibilidad"],
  ])("names the screen under %j", (names, label) => {
    expect(previousScreenLabel(stack(...names))).toBe(label);
  });

  it("names nothing on a stack's root or outside a navigator", () => {
    expect(previousScreenLabel(stack("Payments"))).toBeUndefined();
    expect(previousScreenLabel(undefined)).toBeUndefined();
  });

  it("leaves a screen titled by its data to name itself", () => {
    expect(previousScreenLabel(stack("ClientSearch", "ClientOverview", "ClientBookings"))).toBe(
      undefined,
    );
  });
});

// E-P06, E-P07: «Pago registrado» goes back to its tab's root, named as such.
describe("rootScreenLabel", () => {
  it("names the root of the stack under a finished sale", () => {
    expect(
      rootScreenLabel(stack("ClientSearch", "ClientOverview", "SelectPlan", "ConfirmCashPayment")),
    ).toBe("Clientas");
    expect(rootScreenLabel(stack("Today", "SelectPlan", "ConfirmCashPayment"))).toBe("Hoy");
  });

  it("names nothing outside a navigator", () => {
    expect(rootScreenLabel(undefined)).toBeUndefined();
  });
});
