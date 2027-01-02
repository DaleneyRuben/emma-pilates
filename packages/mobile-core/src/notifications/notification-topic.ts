import type { NotificationDto } from "@pilates/api-contracts";

import type { GlyphName } from "../ui/glyph";

const byType: Readonly<Record<string, GlyphName>> = {
  // C19, 19T: the bill.
  payment_confirmed: "money",
  payment_rejected: "money",
  // V07-04: a nutrition payment about to lapse.
  payment_expiring: "money",
  payment_submitted: "money",
  // I2-aviso: her receipt is still to be uploaded and sent.
  purchase_unfinished: "upload",
  invoice_ready: "document",
  freeze_approved: "circlePause",
  freeze_refused: "circlePause",
  freeze_requested: "circlePause",
  plan_paused: "circlePause",
  plan_pause_changed: "circlePause",
  plan_pause_ended: "circlePause",
  client_plan_pause: "circlePause",
  guest_pass_reward: "gift",
  // C19p: «¡Empezó la preventa de Emma Pilates Studio!».
  presale_started: "gift",
  subscription_expiring: "hourglass",
  classes_ran_out: "hourglass",
  founder_discount_ending: "tag",
  founder_membership_lost: "tag",
  founder_membership_recovered: "tag",
  // Booking ADR-0022: «Ya puedes reservar tu primera clase».
  booking_opened: "calendar",
  session_cancelled: "calendarX",
  booking_cancelled_by_studio: "calendarX",
  booking_made_by_studio: "calendar",
  studio_closed: "calendar",
  session_rescheduled_by_studio: "calendar",
  session_assigned: "calendar",
  waitlist_promoted: "calendar",
  class_reminder_day: "clock",
  class_reminder_hour: "clock",
  feedback_received: "message",
  google_review: "star",
  payout_qr_expiring: "receipt",
  payout_qr_expired: "receipt",
  payout_qr_problem: "receipt",
};

const byPrefix: readonly (readonly [string, GlyphName])[] = [
  ["evaluation_", "leaf"],
  ["lifecycle_", "message"],
];

const byCategory: Readonly<Record<string, GlyphName>> = {
  booking_schedule: "calendar",
  reminder: "bell",
  subscription_payment: "money",
  announcement: "message",
};

/** C2 C: the topic icon of a notice, by its type, else by its category. */
export function notificationTopicIcon({
  category,
  type,
}: Pick<NotificationDto, "category" | "type">): GlyphName {
  if (Object.hasOwn(byType, type)) return byType[type];
  const prefixed = byPrefix.find(([prefix]) => type.startsWith(prefix));
  if (prefixed !== undefined) return prefixed[1];
  return Object.hasOwn(byCategory, category) ? byCategory[category] : "bell";
}
