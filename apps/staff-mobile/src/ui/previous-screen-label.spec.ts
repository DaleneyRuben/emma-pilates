import { previousScreenLabel } from "./previous-screen-label";

const stack = (...names: string[]) => ({
  index: names.length - 1,
  routes: names.map((name) => ({ name })),
});

// Audit E7 (rule 1): a back control names the screen it returns to.
describe("previousScreenLabel", () => {
  it.each([
    [["Payments", "PendingPayments"], "Hoy"],
    [["Payments", "PendingPayments", "ReviewPayment"], "Pagos pendientes"],
    [["Profile", "Notifications"], "Perfil"],
    [["MyPay", "PayStatement", "PayGroup"], "Liquidación"],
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
