import { notificationTopicIcon } from "./notification-topic";

describe("notificationTopicIcon", () => {
  it.each([
    ["payment_confirmed", "subscription_payment", "money"],
    ["payment_rejected", "subscription_payment", "money"],
    ["invoice_ready", "subscription_payment", "document"],
    ["freeze_approved", "subscription_payment", "circlePause"],
    ["freeze_refused", "subscription_payment", "circlePause"],
    ["freeze_requested", "subscription_payment", "circlePause"],
    ["plan_paused", "subscription_payment", "circlePause"],
    ["plan_pause_changed", "subscription_payment", "circlePause"],
    ["plan_pause_ended", "subscription_payment", "circlePause"],
    ["client_plan_pause", "subscription_payment", "circlePause"],
    ["founder_membership_recovered", "subscription_payment", "tag"],
    ["guest_pass_reward", "subscription_payment", "gift"],
    ["subscription_expiring", "reminder", "hourglass"],
    ["classes_ran_out", "reminder", "hourglass"],
    ["founder_membership_lost", "reminder", "tag"],
    ["session_cancelled", "booking_schedule", "calendarX"],
    ["studio_closed", "booking_schedule", "calendar"],
    ["session_rescheduled_by_studio", "booking_schedule", "calendar"],
    ["waitlist_promoted", "booking_schedule", "calendar"],
    ["class_reminder_day", "reminder", "clock"],
    ["class_reminder_hour", "reminder", "clock"],
    ["evaluation_cancelled_by_studio", "booking_schedule", "leaf"],
    ["evaluation_reminder_day", "reminder", "leaf"],
    ["lifecycle_week_1", "reminder", "message"],
    ["google_review", "reminder", "star"],
    // Owner, 2026-11-28: the payout QR's only notice.
    ["payout_qr_problem", "reminder", "receipt"],
  ] as const)("draws %s with its topic icon", (type, category, icon) => {
    expect(notificationTopicIcon({ category, type })).toBe(icon);
  });

  it.each([
    ["booking_schedule", "calendar"],
    ["reminder", "bell"],
    ["subscription_payment", "money"],
    ["announcement", "message"],
  ] as const)("falls back to the %s category's icon for an unknown type", (category, icon) => {
    expect(notificationTopicIcon({ category, type: "something_new" })).toBe(icon);
  });
});
