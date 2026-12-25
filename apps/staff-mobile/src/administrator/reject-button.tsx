import { OutlinedButton, PrimaryButton } from "@pilates/mobile-core";

/**
 * What ends a rejection: the solid button at 40 % while the reason is missing
 * (E-D05a, E-D44a; decision P11), then the Destructivo outline (E-D05).
 */
export function RejectButton({
  busy,
  label,
  onPress,
  ready,
  testID,
}: {
  busy: boolean;
  label: string;
  onPress: () => void;
  ready: boolean;
  testID?: string;
}) {
  // Clearing the reason while it is sent keeps the button that is working.
  return ready || busy ? (
    <OutlinedButton busy={busy} label={label} onPress={onPress} testID={testID} tone="error" />
  ) : (
    <PrimaryButton disabled label={label} onPress={onPress} testID={testID} />
  );
}
