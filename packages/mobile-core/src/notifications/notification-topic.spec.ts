import { notificationTopicIcon } from "./notification-topic";

// The package's TypeScript setup has no Node types, so the spec types the one
// file-system call it needs; Jest runs on Node and provides both.
declare const __dirname: string;
const { readFileSync } = jest.requireActual<{
  readFileSync(path: string, encoding: "utf8"): string;
}>("fs");

// Notices whose approved icon is their category's. A new type goes here only
// when its drawing shows that icon; any other gets its own in the map.
const drawnByCategory = [
  "attendance_reminder",
  "attendance_review",
  "day_off_approved",
  "day_off_rejected",
  "day_off_requested",
  "equipment_issue_reported",
  // C19j, C19k: the bill, as every notice of a payment.
  "payment_observed",
  "payment_regularization_rejected",
  "payment_regularized",
  "purchase_voided",
  "salaries_due",
  "salary_attendance_missing",
  "salary_held",
  "salary_paid",
  "salary_ready",
  "sale_mistake_reported",
];

describe("notificationTopicIcon", () => {
  it.each([
    ["payment_confirmed", "subscription_payment", "money"],
    ["payment_rejected", "subscription_payment", "money"],
    // V07-04: the receipt about to lapse, and what she reads if it did.
    ["payment_expiring", "subscription_payment", "money"],
    ["evaluation_payment_expired", "booking_schedule", "leaf"],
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
    ["booking_cancelled_by_studio", "booking_schedule", "calendarX"],
    ["booking_made_by_studio", "booking_schedule", "calendar"],
    ["studio_closed", "booking_schedule", "calendar"],
    ["session_rescheduled_by_studio", "booking_schedule", "calendar"],
    ["waitlist_promoted", "booking_schedule", "calendar"],
    ["class_reminder_day", "reminder", "clock"],
    ["class_reminder_hour", "reminder", "clock"],
    ["evaluation_cancelled_by_studio", "booking_schedule", "leaf"],
    ["evaluation_reminder_day", "reminder", "leaf"],
    ["lifecycle_week_1", "reminder", "message"],
    ["google_review", "reminder", "star"],
    ["booking_opened", "announcement", "calendar"],
    // C19p: the presale has begun.
    ["presale_started", "announcement", "gift"],
    ["purchase_unfinished", "reminder", "upload"],
    ["founder_discount_ending", "reminder", "tag"],
    ["lifecycle_day_2", "reminder", "message"],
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

  // «Ya puedes reservar tu primera clase» drew the bubble of an announcement:
  // the server's catalogue is the list of every notice it can send.
  it("has an icon of its own for every notice the server sends, or an approved category", () => {
    const catalogue = readFileSync(
      `${__dirname}/../../../../apps/backend/src/notifications/push/notification-catalog.ts`,
      "utf8",
    );
    const types = [...catalogue.matchAll(/^ {2}([a-z_0-9]+): \{/gm)].map(([, type]) => type);
    expect(types).toContain("booking_opened");

    // With no category to fall back on, only an icon of its own is not the bell.
    const without = types.filter(
      (type) => notificationTopicIcon({ category: "none", type } as never) === "bell",
    );
    expect(without.sort()).toEqual(drawnByCategory);
  });
});
