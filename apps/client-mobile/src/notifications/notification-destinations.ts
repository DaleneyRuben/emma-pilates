export type ClientNotificationRoute =
  | readonly [
      "ProfileTab",
      {
        screen:
          "Subscription" | "EvaluationAvailability" | "PaymentStatus" | "MyInvoices" | "Plans";
      },
    ]
  | readonly ["ProfileTab", { screen: "RegularizePayment"; params: { paymentId?: string } }]
  | readonly ["ProfileTab", { screen: "Payment"; params: { purchaseIntentId?: string } }]
  | readonly ["Booking", { screen: "Browse" }]
  | readonly ["Bookings", { screen: "MyBookings" }];

const routes: Readonly<Record<string, ClientNotificationRoute>> = {
  subscription: ["ProfileTab", { screen: "Subscription" }],
  // Finding 70: one «Evaluación nutricional» holds the booked ones too.
  evaluation: ["ProfileTab", { screen: "EvaluationAvailability" }],
  payment: ["ProfileTab", { screen: "PaymentStatus" }],
  // FIX-044: «Tu factura está lista».
  invoice: ["ProfileTab", { screen: "MyInvoices" }],
  booking: ["Bookings", { screen: "MyBookings" }],
  // A cancelled Session has no detail to open; its Bookings do.
  session: ["Bookings", { screen: "MyBookings" }],
  // Follow-up 338b (C19p): the preventa started; Elige tu plan.
  plans: ["ProfileTab", { screen: "Plans" }],
};

// Follow-up 331 (C1): these payment notices open where she sends a new
// receipt for that payment, not the status of her latest purchase.
const regularizes: ReadonlySet<string> = new Set([
  "payment_observed",
  "payment_regularization_rejected",
]);

const classes: ClientNotificationRoute = ["Booking", { screen: "Browse" }];

// The one map from a notification's destination to a Client screen, shared by
// the inbox and push taps (NOT-002).
export function clientNotificationDestination(
  destinationType: string | null,
  type?: string,
  destinationId?: string | null,
): ClientNotificationRoute | null {
  // Booking ADR-0020: «Te falta un paso» opens that purchase, not a payment's status.
  if (type === "purchase_unfinished") {
    return [
      "ProfileTab",
      { screen: "Payment", params: { purchaseIntentId: destinationId ?? undefined } },
    ];
  }
  if (type !== undefined && regularizes.has(type)) {
    return [
      "ProfileTab",
      { screen: "RegularizePayment", params: { paymentId: destinationId ?? undefined } },
    ];
  }
  // Booking ADR-0022: «Ya puedes reservar tu primera clase» opens the classes.
  // Who cannot book yet gets the same type with her Plan as its destination.
  const announcesBooking = type === "booking_opened" && destinationType === "booking";
  const listed =
    destinationType !== null && Object.hasOwn(routes, destinationType)
      ? routes[destinationType]
      : null;
  const route = announcesBooking ? classes : listed;
  if (route === null) return null;
  // Walkthrough n.º 55: React Navigation applies a params object only once,
  // so each notification gets its own copy.
  const [tab, params] = route;
  return [tab, { ...params }] as ClientNotificationRoute;
}
