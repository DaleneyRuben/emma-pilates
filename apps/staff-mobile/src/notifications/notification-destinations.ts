import type { AppRole } from "@pilates/mobile-core";

export type StaffRole = Exclude<AppRole, "client">;

// Each role has a tab bar (follow-up 225 §8), so a destination names the tab
// and the screen inside its stack.
export type StaffNotificationRoute =
  | readonly ["AgendaTab", { screen: "Agenda" }]
  | readonly ["ClientsTab", { screen: "ClientOverview"; params: { clientId: string } }]
  | readonly ["PaymentsTab", { screen: "PendingPayments" | "Salaries"; initial: false }]
  | readonly [
      "PaymentsTab",
      { screen: "PaySalary"; params: { statementId: string }; initial: false },
    ]
  | readonly ["PayTab", { screen: "MyPay" }]
  | readonly ["ProfileTab", { screen: "MyPay"; initial: false }]
  | readonly ["PaymentsTab", { screen: "ReviewPayment"; params: { paymentId: string } }]
  | readonly ["PaymentsTab", { screen: "Freezes" }]
  | readonly ["PaymentsTab", { screen: "ReviewFreeze"; params: { freezeId: string } }]
  | readonly [
      "PaymentsTab" | "ScheduleTab",
      { screen: "EquipmentFaults"; params: { branchId: string }; initial: false },
    ]
  | readonly ["ProfileTab", { screen: "PayoutQr"; initial: false }]
  | readonly ["ProfileTab", { screen: "Comments"; initial: false }]
  | readonly ["ProfileTab", { screen: "Comment"; params: { feedbackId: string }; initial: false }];

// The one map from a notification's destination to a Staff screen, shared by
// the inbox and push taps (NOT-002). Mi agenda is the first tab of the Trainer
// and the Nutritionist; the Administrator reviews a submitted payment; the
// Assistant opens the named Client.
export function staffNotificationDestination(
  role: StaffRole,
  destinationType: string | null,
  destinationId: string | null,
): StaffNotificationRoute | null {
  if (
    (role === "trainer" && destinationType === "trainer_schedule") ||
    (role === "nutritionist" && destinationType === "nutritionist_agenda")
  ) {
    return ["AgendaTab", { screen: "Agenda" }];
  }
  if (role === "administrator" && destinationType === "payment") {
    return destinationId === null
      ? // E-D01: the payments to confirm open over her home.
        ["PaymentsTab", { screen: "PendingPayments", initial: false }]
      : ["PaymentsTab", { screen: "ReviewPayment", params: { paymentId: destinationId } }];
  }
  if (role === "assistant" && destinationType === "client" && destinationId !== null) {
    return ["ClientsTab", { screen: "ClientOverview", params: { clientId: destinationId } }];
  }
  if (role === "administrator" && destinationType === "freeze") {
    return destinationId === null
      ? ["PaymentsTab", { screen: "Freezes" }]
      : ["PaymentsTab", { screen: "ReviewFreeze", params: { freezeId: destinationId } }];
  }
  // Walkthrough n.º 11 (E-F20): a comment's notice opens that comment.
  if (role === "administrator" && destinationType === "feedback") {
    return destinationId === null
      ? ["ProfileTab", { screen: "Comments", initial: false }]
      : [
          "ProfileTab",
          { screen: "Comment", params: { feedbackId: destinationId }, initial: false },
        ];
  }
  // Owner, 2026-11-28 (placement A): a new fault opens its Branch's faults, in
  // Pagos for the Administrator and Horario for the Coordinator.
  if (destinationType === "equipment_issues" && destinationId !== null) {
    if (role === "administrator" || role === "coordinator") {
      return [
        role === "administrator" ? "PaymentsTab" : "ScheduleTab",
        { screen: "EquipmentFaults", params: { branchId: destinationId }, initial: false },
      ];
    }
  }
  // Owner, 2026-11-28: «Sueldos de … por pagar» opens Sueldos, «Ya puedes
  // pagarle a …» that salary; only the Administrator sees pay.
  if (role === "administrator" && destinationType === "staff_pay") {
    return ["PaymentsTab", { screen: "Salaries", initial: false }];
  }
  if (role === "administrator" && destinationType === "staff_pay_statement") {
    return destinationId === null
      ? ["PaymentsTab", { screen: "Salaries", initial: false }]
      : [
          "PaymentsTab",
          { screen: "PaySalary", params: { statementId: destinationId }, initial: false },
        ];
  }
  // «Te pagamos tu sueldo» opens Mis pagos: a tab of its own (E8), or over
  // Perfil for the Assistant, whose bar is full.
  if (destinationType === "own_pay" && role !== "administrator") {
    return role === "assistant"
      ? ["ProfileTab", { screen: "MyPay", initial: false }]
      : ["PayTab", { screen: "MyPay" }];
  }
  // FIX-072: every role keeps a payout QR; its reminder opens it over Perfil.
  if (destinationType === "payout_qr") {
    return ["ProfileTab", { screen: "PayoutQr", initial: false }];
  }
  return null;
}
