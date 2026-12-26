import type { AppRole } from "@pilates/mobile-core";

import type {
  AttendanceReviewParams,
  DaysOffRequestParams,
  ReviewPaymentParams,
  SaleMistakeParams,
} from "../navigation/staff-route-params";

export type StaffRole = Exclude<AppRole, "client">;

// Each role has a tab bar (follow-up 225 §8), so a destination names the tab
// and the screen inside its stack.
export type StaffNotificationRoute =
  | readonly ["AgendaTab", { screen: "Agenda" }]
  | readonly ["AgendaTab", { screen: "Roster"; params: { sessionId: string }; initial: false }]
  | readonly ["AvailabilityTab", { screen: "Availability" }]
  | readonly [
      "ClientsTab",
      { screen: "ClientOverview"; params: { clientId: string }; initial: false },
    ]
  | readonly ["PaymentsTab", { screen: "PendingPayments" | "Salaries"; initial: false }]
  | readonly [
      "PaymentsTab",
      { screen: "PaySalary"; params: { statementId: string }; initial: false },
    ]
  | readonly ["PayTab", { screen: "MyPay" }]
  | readonly ["ProfileTab", { screen: "MyPay"; initial: false }]
  | readonly [
      "PaymentsTab",
      { screen: "ReviewPayment"; params: ReviewPaymentParams; initial: false },
    ]
  | readonly ["PaymentsTab", { screen: "AttendanceReviews"; initial: false }]
  | readonly [
      "PaymentsTab",
      { screen: "AttendanceReview"; params: AttendanceReviewParams; initial: false },
    ]
  | readonly [
      "PaymentsTab" | "HomeTab",
      { screen: "DaysOffRequest"; params: DaysOffRequestParams; initial: false },
    ]
  | readonly ["PaymentsTab", { screen: "SaleMistake"; params: SaleMistakeParams; initial: false }]
  | readonly ["PaymentsTab", { screen: "Freezes" }]
  | readonly ["PaymentsTab", { screen: "ReviewFreeze"; params: { freezeId: string } }]
  | readonly [
      "PaymentsTab" | "HomeTab",
      { screen: "EquipmentFaults"; params: { branchId: string }; initial: false },
    ]
  | readonly ["ProfileTab", { screen: "PayoutQr"; initial: false }]
  | readonly ["ProfileTab", { screen: "Comments"; initial: false }]
  | readonly ["ProfileTab", { screen: "Comment"; params: { feedbackId: string }; initial: false }];

// The one map from a notification's destination to a Staff screen, shared by
// the inbox and push taps (NOT-002). Mi agenda is the first tab of the Trainer
// and the Nutritionist; the Administrator reviews a submitted payment; the
// Assistant opens the named Client. `type` tells apart notices that share a
// destination (redesign round 2: «Venta con error» names a payment too).
export function staffNotificationDestination(
  role: StaffRole,
  destinationType: string | null,
  destinationId: string | null,
  type: string | null = null,
): StaffNotificationRoute | null {
  // Staff usability 1.1: «Falta tomar asistencia» carries its class.
  if (role === "trainer" && destinationType === "trainer_schedule" && destinationId !== null) {
    return [
      "AgendaTab",
      { screen: "Roster", params: { sessionId: destinationId }, initial: false },
    ];
  }
  if (
    // A class administration cancelled names itself; her agenda is where it was (audit 2-170).
    (role === "trainer" &&
      (destinationType === "trainer_schedule" || destinationType === "session")) ||
    (role === "nutritionist" && destinationType === "nutritionist_agenda")
  ) {
    return ["AgendaTab", { screen: "Agenda" }];
  }
  if (role === "administrator" && destinationType === "payment") {
    if (destinationId === null) {
      // E-D01: the payments to confirm open over her home.
      return ["PaymentsTab", { screen: "PendingPayments", initial: false }];
    }
    // E-D43: the sale someone reported as wrong, not Confirmar pago.
    if (type === "sale_mistake_reported") {
      return [
        "PaymentsTab",
        { screen: "SaleMistake", params: { paymentId: destinationId }, initial: false },
      ];
    }
    // Decision 5.1 (E-D39): Confirmar pago goes on to the next one to confirm.
    return [
      "PaymentsTab",
      {
        screen: "ReviewPayment",
        params: { paymentId: destinationId, queue: true },
        initial: false,
      },
    ];
  }
  // E-D41/D41a: the Trainer marked attendance but reception marked nobody.
  if (role === "administrator" && destinationType === "attendance_review") {
    return destinationId === null
      ? ["PaymentsTab", { screen: "AttendanceReviews", initial: false }]
      : [
          "PaymentsTab",
          { screen: "AttendanceReview", params: { sessionId: destinationId }, initial: false },
        ];
  }
  // E-D44: a Nutritionist's days off wait for the Administrator or the
  // Coordinator; once decided, the Nutritionist sees them on Disponibilidad.
  if (destinationType === "day_off") {
    if (role === "nutritionist") return ["AvailabilityTab", { screen: "Availability" }];
    if ((role === "administrator" || role === "coordinator") && destinationId !== null) {
      return [
        role === "administrator" ? "PaymentsTab" : "HomeTab",
        { screen: "DaysOffRequest", params: { dayOffId: destinationId }, initial: false },
      ];
    }
  }
  // Follow-up 347 (E-F33): the Administrator hears of a health pause the Coordinator gave.
  if (
    (role === "assistant" || role === "administrator") &&
    destinationType === "client" &&
    destinationId !== null
  ) {
    return [
      "ClientsTab",
      { screen: "ClientOverview", params: { clientId: destinationId }, initial: false },
    ];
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
  // Owner, 2026-11-28 (placement A): a new fault opens its Branch's faults,
  // over Inicio for the Administrator and (E-K06) for the Coordinator.
  if (destinationType === "equipment_issues" && destinationId !== null) {
    if (role === "administrator" || role === "coordinator") {
      return [
        role === "administrator" ? "PaymentsTab" : "HomeTab",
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
