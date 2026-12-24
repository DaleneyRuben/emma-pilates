import type { BookingListParams } from "../booking/booking-list";

export type HomeNavigation = {
  navigate: {
    (screen: "Booking", params: BookingListParams): void;
    (screen: "Payment", params: { purchaseIntentId: string }): void;
    (screen: "Plans", params: { purchaseClosed: true }): void;
    (
      screen:
        | "Bookings"
        | "Plans"
        | "PaymentStatus"
        | "RegularizePayment"
        | "Subscription"
        | "EvaluationAvailability"
        | "Notifications"
        | "ProfileTab"
        | "Referrals",
    ): void;
    (screen: "ProfileTab", params: { screen: "Studio" | "StudioRules"; initial: false }): void;
  };
};
