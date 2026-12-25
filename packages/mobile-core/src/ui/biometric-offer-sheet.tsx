import { StyleSheet, View } from "react-native";

import { biometricCopy } from "../auth/biometric-copy";
import { FormSheet } from "./form-sheet";
import { PrimaryButton } from "./primary-button";
import { SheetHeading } from "./sheet-header";
import { SheetLeadDisc } from "./sheet-pieces";
import { Text } from "./text";
import { spacing } from "./tokens";

type BiometricOfferSheetProps = {
  /** The prompt is open: the action spins and the X waits. */
  busy?: boolean;
  /** The X, the scrim, a swipe or Android back: the offer is declined. */
  onDismiss: () => void;
  /** It has left the screen (FormSheet's onDismissed). */
  onDismissed?: () => void;
  onEnable: () => void;
  visible: boolean;
};

/**
 * Right after a password sign-in, a sheet asks about Face ID or the
 * fingerprint: the glyph on the 56 pt lead disc, one question and its one
 * action; closing the sheet declines (owner, 2026-11-23; boards C01q, C02k,
 * E-A11a; design principles §2).
 */
export function BiometricOfferSheet({
  busy = false,
  onDismiss,
  onDismissed,
  onEnable,
  visible,
}: BiometricOfferSheetProps) {
  const copy = biometricCopy();
  return (
    <FormSheet
      closeTestID="biometric-offer-close"
      contentStyle={styles.content}
      locked={busy}
      onClose={onDismiss}
      onDismissed={onDismissed}
      testID="biometric-offer-sheet"
      visible={visible}
    >
      <SheetLeadDisc icon={copy.glyph} testID="biometric-offer-disc" />
      <SheetHeading centred>{copy.offerTitle}</SheetHeading>
      <Text style={styles.note} variant="cuerpo">
        {copy.offerNote}
      </Text>
      <View style={styles.action}>
        <PrimaryButton
          busy={busy}
          icon={copy.glyph}
          label={copy.offerAction}
          onPress={onEnable}
          testID="biometric-offer-enable"
        />
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  action: { alignSelf: "stretch", marginTop: spacing.md },
  content: { alignItems: "center", gap: spacing.md },
  note: { textAlign: "center" },
});
