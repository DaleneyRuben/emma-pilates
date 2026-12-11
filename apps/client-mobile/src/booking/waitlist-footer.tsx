import { OutlinedButton, PrimaryButton } from "@pilates/mobile-core";

/**
 * The class detail's footer on a full class (round 2, owner D5/D6): the
 * outline «Salir de la lista de espera» once she is on it (C04g), the off
 * «Lista de espera cerrada» inside the window (C04h), or the solid «Unirme a
 * la lista de espera» with no line around it (C04b).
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
      />
    );
  }
  if (!open) return <PrimaryButton disabled label="Lista de espera cerrada" />;
  return (
    <PrimaryButton
      busy={submitting}
      label="Unirme a la lista de espera"
      onPress={onJoin}
      testID="session-join-waitlist"
    />
  );
}
