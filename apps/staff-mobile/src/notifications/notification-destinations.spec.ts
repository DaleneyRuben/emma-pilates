import { staffNotificationDestination } from "./notification-destinations";

const paymentId = "22222222-2222-4222-8222-222222222222";
const clientId = "33333333-3333-4333-8333-333333333333";

describe("staffNotificationDestination", () => {
  it("opens Mi agenda for the Trainer's and Nutritionist's schedule notices", () => {
    // Audit 2-170: a class administration cancelled opens her agenda too.
    expect(staffNotificationDestination("trainer", "session", "session-1")).toEqual([
      "AgendaTab",
      { screen: "Agenda" },
    ]);
    expect(staffNotificationDestination("trainer", "trainer_schedule", null)).toEqual([
      "AgendaTab",
      { screen: "Agenda" },
    ]);
    expect(staffNotificationDestination("nutritionist", "nutritionist_agenda", null)).toEqual([
      "AgendaTab",
      { screen: "Agenda" },
    ]);
  });

  // Decision 5.1 (E-D39): a payment's notice opens Confirmar pago in its queue.
  it("opens the submitted payment for the Administrator, in the queue", () => {
    expect(staffNotificationDestination("administrator", "payment", paymentId)).toEqual([
      "PaymentsTab",
      { screen: "ReviewPayment", params: { paymentId, queue: true }, initial: false },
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
      { screen: "ClientOverview", params: { clientId }, initial: false },
    ]);
  });

  // Follow-up 347 (E-F33): the Coordinator gave, changed or ended a health pause.
  it("opens the paused Client's file for the Administrator", () => {
    expect(
      staffNotificationDestination("administrator", "client", clientId, "client_plan_pause"),
    ).toEqual(["ClientsTab", { screen: "ClientOverview", params: { clientId }, initial: false }]);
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
    ["trainer", "attendance_review"],
    ["coordinator", "attendance_review"],
    ["trainer", "day_off"],
    ["assistant", "day_off"],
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

  // Redesign round 2 (P0C item 3): the notices the staff usability backend sends.
  describe("round two notices", () => {
    const sessionId = "44444444-4444-4444-8444-444444444444";
    const dayOffId = "55555555-5555-4555-8555-555555555555";

    // Staff usability 1.1: «Falta tomar asistencia» carries its class.
    it("opens the class's attendance from the Trainer's reminder", () => {
      expect(
        staffNotificationDestination(
          "trainer",
          "trainer_schedule",
          sessionId,
          "attendance_reminder",
        ),
      ).toEqual(["AgendaTab", { screen: "Roster", params: { sessionId }, initial: false }]);
    });

    it("keeps opening Mi agenda for a Trainer notice that names no class", () => {
      expect(
        staffNotificationDestination("trainer", "trainer_schedule", null, "session_assigned"),
      ).toEqual(["AgendaTab", { screen: "Agenda" }]);
    });

    it("opens the attendance to review for the Administrator (E-D41a)", () => {
      expect(staffNotificationDestination("administrator", "attendance_review", sessionId)).toEqual(
        ["PaymentsTab", { screen: "AttendanceReview", params: { sessionId }, initial: false }],
      );
      expect(staffNotificationDestination("administrator", "attendance_review", null)).toEqual([
        "PaymentsTab",
        { screen: "AttendanceReviews", initial: false },
      ]);
    });

    it.each([
      ["administrator", "PaymentsTab"],
      ["coordinator", "HomeTab"],
    ] as const)("opens the days-off request for the %s (E-D44)", (role, tabName) => {
      expect(staffNotificationDestination(role, "day_off", dayOffId, "day_off_requested")).toEqual([
        tabName,
        { screen: "DaysOffRequest", params: { dayOffId }, initial: false },
      ]);
    });

    it.each(["day_off_approved", "day_off_rejected"])(
      "opens Disponibilidad for the Nutritionist's %s",
      (type) => {
        expect(staffNotificationDestination("nutritionist", "day_off", dayOffId, type)).toEqual([
          "AvailabilityTab",
          { screen: "Availability" },
        ]);
      },
    );

    it("opens the reported sale, not Confirmar pago, for «Venta con error» (E-D43)", () => {
      expect(
        staffNotificationDestination(
          "administrator",
          "payment",
          paymentId,
          "sale_mistake_reported",
        ),
      ).toEqual(["PaymentsTab", { screen: "SaleMistake", params: { paymentId }, initial: false }]);
    });

    // E-K06: her faults open from Inicio now.
    it("opens a Branch's faults over the Coordinator's Inicio", () => {
      expect(staffNotificationDestination("coordinator", "equipment_issues", dayOffId)).toEqual([
        "HomeTab",
        { screen: "EquipmentFaults", params: { branchId: dayOffId }, initial: false },
      ]);
    });
  });
});
