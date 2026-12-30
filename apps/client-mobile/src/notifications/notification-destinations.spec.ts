import { clientNotificationDestination } from "./notification-destinations";

describe("clientNotificationDestination", () => {
  it.each([
    ["subscription", ["ProfileTab", { screen: "Subscription" }]],
    ["evaluation", ["ProfileTab", { screen: "EvaluationAvailability" }]],
    ["payment", ["ProfileTab", { screen: "PaymentStatus" }]],
    ["booking", ["Bookings", { screen: "MyBookings" }]],
    // A cancelled Session has no detail to open; its Bookings do.
    ["session", ["Bookings", { screen: "MyBookings" }]],
    // Follow-up 338b (C19p): the preventa's push opens Elige tu plan.
    ["plans", ["ProfileTab", { screen: "Plans" }]],
  ])("opens %s where the inbox does", (destinationType, route) => {
    expect(clientNotificationDestination(destinationType)).toEqual(route);
  });

  // Follow-up 331 (C1): an observed payment opens where she regularizes it.
  it.each(["payment_observed", "payment_regularization_rejected"])(
    "opens Regulariza tu pago for %s",
    (type) => {
      expect(clientNotificationDestination("payment", type, "payment-1")).toEqual([
        "ProfileTab",
        { screen: "RegularizePayment", params: { paymentId: "payment-1" } },
      ]);
    },
  );

  // Booking ADR-0020: «Te falta un paso» opens the purchase it speaks of.
  it("opens the unfinished purchase of its reminder", () => {
    expect(clientNotificationDestination("payment", "purchase_unfinished", "intent-1")).toEqual([
      "ProfileTab",
      { screen: "Payment", params: { purchaseIntentId: "intent-1" } },
    ]);
  });

  // Booking ADR-0022: who cannot book yet gets her own date, and Mi plan.
  it.each([
    ["booking", ["Booking", { screen: "Browse" }]],
    ["subscription", ["ProfileTab", { screen: "Subscription" }]],
  ])("opens the announcement of booking where its %s says", (destinationType, route) => {
    expect(clientNotificationDestination(destinationType, "booking_opened", null)).toEqual(route);
  });

  it("keeps a payment's other notices on its status", () => {
    expect(clientNotificationDestination("payment", "payment_rejected")).toEqual([
      "ProfileTab",
      { screen: "PaymentStatus" },
    ]);
  });

  it.each([null, "trainer_schedule", "unknown"])("opens nothing for %s", (destinationType) => {
    expect(clientNotificationDestination(destinationType)).toBeNull();
  });

  // Walkthrough n.º 55: React Navigation applies a params object once, so a
  // second notification to the same screen needs params of its own.
  it("gives each notification its own params", () => {
    const [, first] = clientNotificationDestination("subscription")!;
    const [, second] = clientNotificationDestination("subscription")!;

    expect(second).toEqual(first);
    expect(second).not.toBe(first);
  });
});
