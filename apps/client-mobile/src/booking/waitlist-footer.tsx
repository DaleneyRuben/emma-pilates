import { OutlinedButton, PrimaryButton } from "@pilates/mobile-core";

import { BlockedFooter } from "./blocked-footer";

/**
 * The class detail's footer on a full class (round 2, owner D5/D6): the
 * red outline «Salir de la lista de espera» once she is on it (C04g), the neutral
 * line «La lista de espera ya está cerrada.» inside the window (C04h, follow-up
 * 337h), or the solid «Unirme a la lista de espera» with no line around it (C04b).
 */
export function WaitlistFooter({
  canLeave,
  onJoin,
  onLeave,
  open,
  submitting,
  waitlisted,
}: {
  canLeave: boolean;
  onJoin: () => void;
  onLeave: () => void;
  open: boolean;
  submitting: boolean;
  waitlisted: boolean;
}) {
  if (waitlisted) {
    return (
      <OutlinedButton
        busy={submitting}
        disabled={!canLeave}
        label="Salir de la lista de espera"
        onPress={onLeave}
        testID="session-leave-waitlist"
        tone="error"
      />
    );
  }
  if (!open) return <BlockedFooter reason="La lista de espera ya está cerrada." />;
  return (
    <PrimaryButton
      busy={submitting}
      label="Unirme a la lista de espera"
      onPress={onJoin}
      testID="session-join-waitlist"
    />
  );
}
