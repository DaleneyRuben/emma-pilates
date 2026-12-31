import type { NotificationDto } from "@pilates/api-contracts";

export type ClientNotificationActionRoute =
  | readonly ["Booking", { screen: "Browse" }]
  | readonly ["Bookings", { screen: "MyBookings" }]
  | readonly [
      "ProfileTab",
      {
        screen:
          "EvaluationAvailability" | "MyInvoices" | "PaymentStatus" | "Plans" | "Subscription";
      },
    ]
  | readonly ["ProfileTab", { screen: "RegularizePayment"; params: { paymentId?: string } }]
  | readonly ["ProfileTab", { screen: "Payment"; params: { purchaseIntentId?: string } }]
  | readonly ["ProfileTab", { screen: "InvoiceDetail"; params: { paymentId: string } }];

export type ClientNotificationAction = { label: string; route: ClientNotificationActionRoute };

type Notice = Pick<NotificationDto, "type" | "destinationType" | "destinationId">;

const book = { label: "Reservar una clase", route: ["Booking", { screen: "Browse" }] } as const;
const myBookings = {
  label: "Ver mis reservas",
  route: ["Bookings", { screen: "MyBookings" }],
} as const;
const myEvaluation = {
  label: "Ver mi evaluación",
  route: ["ProfileTab", { screen: "EvaluationAvailability" }],
} as const;
const anotherSlot = { ...myEvaluation, label: "Elegir otro horario" };
const plans = { label: "Ver planes", route: ["ProfileTab", { screen: "Plans" }] } as const;
const myPlan = { label: "Ver mi plan", route: ["ProfileTab", { screen: "Subscription" }] } as const;
// Follow-up 331 (C1): an observed payment, or its new receipt refused.
const regularize = ({ destinationId }: Notice): ClientNotificationAction => ({
  label: "Regularizar mi pago",
  route: [
    "ProfileTab",
    { screen: "RegularizePayment", params: { paymentId: destinationId ?? undefined } },
  ],
});

const byType: Readonly<Record<string, (notice: Notice) => ClientNotificationAction>> = {
  // An evaluation's payment notices belong to the evaluation, not the plan.
  payment_confirmed: ({ destinationType }) =>
    destinationType === "evaluation" ? myEvaluation : book,
  payment_rejected: ({ destinationType }) =>
    destinationType === "evaluation"
      ? myEvaluation
      : { label: "Ver mi pago", route: ["ProfileTab", { screen: "PaymentStatus" }] },
  invoice_ready: ({ destinationId }) => ({
    label: "Ver factura",
    route:
      destinationId === null || destinationId === undefined
        ? ["ProfileTab", { screen: "MyInvoices" }]
        : ["ProfileTab", { screen: "InvoiceDetail", params: { paymentId: destinationId } }],
  }),
  // Booking ADR-0020: her purchase ends soon (I2-aviso).
  purchase_unfinished: ({ destinationId }) => ({
    label: "Enviar comprobante",
    route: [
      "ProfileTab",
      { screen: "Payment", params: { purchaseIntentId: destinationId ?? undefined } },
    ],
  }),
  payment_observed: regularize,
  payment_regularization_rejected: regularize,
  payment_regularized: () => myPlan,
  // C7: a voided sale says nothing more than Mi plan does.
  purchase_voided: () => myPlan,
  freeze_approved: () => myPlan,
  freeze_refused: () => myPlan,
  // Follow-up 347 (C19q, C19r): a pause the studio gave, changed, ended or removed.
  plan_paused: () => myPlan,
  plan_pause_changed: () => myPlan,
  plan_pause_ended: () => book,
  founder_membership_recovered: () => myPlan,
  // Idea 17: the class won by an invitation, in her plan or in the next one.
  guest_pass_reward: ({ destinationType }) => (destinationType === "plans" ? plans : myPlan),
  subscription_expiring: () => ({ ...plans, label: "Renovar mi plan" }),
  // Idea 13 (owner, 2026-12-23).
  classes_ran_out: () => ({ ...plans, label: "Renovar mi plan" }),
  // Idea 9 (owner, 2026-12-23): two days left to keep her 15 %.
  founder_discount_ending: () => ({ ...plans, label: "Renovar mi plan" }),
  founder_membership_lost: () => plans,
  // Follow-up 338b (C19p): «¡Empezó la preventa de Emma Pilates Studio!».
  presale_started: () => ({ ...plans, label: "Ver los planes" }),
  session_cancelled: () => ({ ...book, label: "Reservar otra clase" }),
  // «Cerrar días» (owner, 2026-12-23).
  studio_closed: () => myPlan,
  session_rescheduled_by_studio: () => myBookings,
  // V02-12 (owner, 2026-12-30): the studio booked or cancelled for her.
  booking_made_by_studio: () => myBookings,
  booking_cancelled_by_studio: () => ({ ...book, label: "Reservar otra clase" }),
  waitlist_promoted: () => myBookings,
  class_reminder_day: () => myBookings,
  class_reminder_hour: () => myBookings,
  evaluation_cancelled_by_studio: () => anotherSlot,
  // V07-04: her payment lapsed, and the appointment with it.
  evaluation_payment_expired: () => anotherSlot,
  evaluation_reschedule_required: () => anotherSlot,
  evaluation_reminder_day: () => myEvaluation,
  evaluation_reminder_hour: () => myEvaluation,
  lifecycle_day_2: () => book,
  // Booking ADR-0022: the studio opened booking.
  booking_opened: () => book,
  lifecycle_day_90: () => plans,
};

/**
 * C2 C (owner 2026-11-19): the direct action under a Client notice, on a
 * screen the Client app has; a notice with nothing sensible to do has none.
 */
export function clientNotificationAction(
  notice: Notice,
  /** Her paid Plan starts so late that none of its classes is open (I1-aviso-pago-lejos). */
  cannotBookYet = false,
): ClientNotificationAction | null {
  if (!Object.hasOwn(byType, notice.type)) return null;
  const action = byType[notice.type](notice);
  const { label, route } = cannotBookYet && action.route === book.route ? myPlan : action;
  // Walkthrough n.º 55: React Navigation applies a params object only once,
  // so each notice gets its own copy.
  return { label, route: [route[0], { ...route[1] }] as ClientNotificationActionRoute };
}
