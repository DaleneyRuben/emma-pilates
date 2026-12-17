import { NoticeRow, OutlinedButton } from "@pilates/mobile-core";

/** The one next step a blocked class detail may offer, as the outlined button (C04g). */
export type BlockedAction = {
  busy?: boolean;
  label: string;
  onPress: () => void;
  testID?: string;
};

/**
 * Follow-up 337h (owner's Option A): a class she cannot book says why once, in
 * the neutral ink notice with the info glyph (C04p's `aviso`), and offers at
 * most one outlined next step. No off button; red stays for a retry (C04k).
 */
export function BlockedFooter({ action, reason }: { action?: BlockedAction; reason: string }) {
  return (
    <>
      <NoticeRow icon="info" message={reason} testID="session-blocked-reason" />
      {action === undefined ? null : (
        <OutlinedButton
          busy={action.busy}
          label={action.label}
          onPress={action.onPress}
          testID={action.testID}
        />
      )}
    </>
  );
}

/** The refusals a retry cannot fix (C04k2–C04k8): the class detail turns blocked. */
const blockingRefusals = new Set([
  "booking_before_start_date",
  "booking_during_freeze",
  "booking_window_exceeded",
  "guest_pass_last_place",
  "guest_pass_already_used",
  "active_booking_exists",
  "no_eligible_subscription",
  "subscription_paused",
]);

export function blocksBooking(code: string | undefined): boolean {
  return code !== undefined && blockingRefusals.has(code);
}

/** C04k4–C04k8's next step for a refusal, if it has one. */
export function refusalAction(
  code: string,
  go: { anotherClass: () => void; myBookings: () => void; plans: () => void },
): BlockedAction | undefined {
  switch (code) {
    case "booking_during_freeze":
      return { label: "Elegir otro día", onPress: go.anotherClass };
    case "guest_pass_last_place":
      return { label: "Elegir otra clase", onPress: go.anotherClass };
    case "guest_pass_already_used":
    case "no_eligible_subscription":
      return { label: "Comprar un plan", onPress: go.plans };
    case "active_booking_exists":
      return { label: "Ver mi reserva", onPress: go.myBookings };
    default:
      return undefined;
  }
}
