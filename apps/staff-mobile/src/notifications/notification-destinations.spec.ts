import { staffNotificationDestination } from "./notification-destinations";

const paymentId = "22222222-2222-4222-8222-222222222222";
const clientId = "33333333-3333-4333-8333-333333333333";

describe("staffNotificationDestination", () => {
  it("opens Mi agenda for the Trainer's and Nutritionist's schedule notices", () => {
    expect(staffNotificationDestination("trainer", "trainer_schedule", null)).toEqual([
      "AgendaTab",
      { screen: "Agenda" },
    ]);
    expect(staffNotificationDestination("nutritionist", "nutritionist_agenda", null)).toEqual([
      "AgendaTab",
      { screen: "Agenda" },
    ]);
  });

  it("opens the submitted payment for the Administrator", () => {
    expect(staffNotificationDestination("administrator", "payment", paymentId)).toEqual([
      "PaymentsTab",
      { screen: "ReviewPayment", params: { paymentId } },
    ]);
  });

  // E-D01: the payments to confirm open over the Administrator's home.
  it("opens the pending payments when the payment is not named", () => {
    expect(staffNotificationDestination("administrator", "payment", null)).toEqual([
      "PaymentsTab",
      { screen: "PendingPayments", initial: false },
    ]);
  });

  it("opens the named Client for the Assistant", () => {
    expect(staffNotificationDestination("assistant", "client", clientId)).toEqual([
      "ClientsTab",
      { screen: "ClientOverview", params: { clientId } },
    ]);
  });

  it("opens nothing for an Assistant notice that names no Client", () => {
    expect(staffNotificationDestination("assistant", "client", null)).toBeNull();
  });

  it("opens the Freeze review for the Administrator", () => {
    expect(staffNotificationDestination("administrator", "freeze", paymentId)).toEqual([
      "PaymentsTab",
      { screen: "ReviewFreeze", params: { freezeId: paymentId } },
    ]);
  });

  // FIX-072: a payout QR reminder opens «Mi QR de cobro» over Perfil.
  it.each(["trainer", "assistant", "nutritionist", "coordinator", "administrator"] as const)(
    "opens Mi QR de cobro for the %s",
    (role) => {
      expect(staffNotificationDestination(role, "payout_qr", paymentId)).toEqual([
        "ProfileTab",
        { screen: "PayoutQr", initial: false },
      ]);
    },
  );

  it.each([
    ["assistant", "payment"],
    ["trainer", "nutritionist_agenda"],
    ["trainer", "client"],
    ["administrator", "trainer_schedule"],
    ["trainer", null],
  ] as const)("opens nothing for a %s notice about %s", (role, destinationType) => {
    expect(staffNotificationDestination(role, destinationType, paymentId)).toBeNull();
  });

  // Walkthrough n.º 11 (E-F20).
  it("opens a comment for the Administrator, and nothing for a Trainer", () => {
    expect(staffNotificationDestination("administrator", "feedback", paymentId)).toEqual([
      "ProfileTab",
      { screen: "Comment", params: { feedbackId: paymentId }, initial: false },
    ]);
    expect(staffNotificationDestination("trainer", "feedback", paymentId)).toBeNull();
  });

  // Owner, 2026-11-28: the salary notices.
  it("opens Sueldos for «Sueldos de … por pagar», for the Administrator only", () => {
    expect(staffNotificationDestination("administrator", "staff_pay", null)).toEqual([
      "PaymentsTab",
      { screen: "Salaries", initial: false },
    ]);
    expect(staffNotificationDestination("coordinator", "staff_pay", null)).toBeNull();
  });

  it("opens the salary that became payable, or Sueldos when it is not named", () => {
    expect(
      staffNotificationDestination("administrator", "staff_pay_statement", "statement-1"),
    ).toEqual([
      "PaymentsTab",
      { screen: "PaySalary", params: { statementId: "statement-1" }, initial: false },
    ]);
    expect(staffNotificationDestination("administrator", "staff_pay_statement", null)).toEqual([
      "PaymentsTab",
      { screen: "Salaries", initial: false },
    ]);
    expect(
      staffNotificationDestination("coordinator", "staff_pay_statement", "statement-1"),
    ).toBeNull();
  });

  it.each(["trainer", "coordinator", "nutritionist"] as const)(
    "opens Mis pagos on its tab for the %s paid",
    (role) => {
      expect(staffNotificationDestination(role, "own_pay", "salary-1")).toEqual([
        "PayTab",
        { screen: "MyPay" },
      ]);
    },
  );

  it("opens Mis pagos over Perfil for the Assistant, and nothing for the Administrator", () => {
    expect(staffNotificationDestination("assistant", "own_pay", "salary-1")).toEqual([
      "ProfileTab",
      { screen: "MyPay", initial: false },
    ]);
    expect(staffNotificationDestination("administrator", "own_pay", "salary-1")).toBeNull();
  });
});
