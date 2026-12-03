import { Modal, StyleSheet, View } from "react-native";

import { biometricCopy } from "../auth/biometric-copy";
import { PrimaryButton } from "./primary-button";
import { SheetLeadDisc } from "./sheet-pieces";
import { SheetTitle } from "./sheet-title";
import { TextButton } from "./text-button";
import { colors, radii, shadows, spacing } from "./tokens";

type BiometricOfferSheetProps = {
  /** The prompt is open: the action spins and «Ahora no» waits. */
  busy?: boolean;
  onDismiss: () => void;
  onEnable: () => void;
  visible: boolean;
};

/**
 * Right after a password sign-in, a bottom sheet asks about Face ID or the
 * fingerprint: the glyph on the 56 pt lead disc, one question, two answers
 * (owner, 2026-11-23; redesign boards C01q, C02k, E-A11a).
 */
export function BiometricOfferSheet({
  busy = false,
  onDismiss,
  onEnable,
  visible,
}: BiometricOfferSheetProps) {
  const copy = biometricCopy();
  const dismiss = () => {
    if (!busy) onDismiss();
  };

  return (
    <Modal animationType="slide" onRequestClose={dismiss} transparent visible={visible}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} testID="biometric-offer-sheet">
          <View style={styles.grabber} />
          <SheetLeadDisc icon={copy.glyph} testID="biometric-offer-disc" />
          <SheetTitle style={styles.centered}>{copy.offerTitle}</SheetTitle>
          <PrimaryButton
            busy={busy}
            icon={copy.glyph}
            label={copy.offerAction}
            onPress={onEnable}
            testID="biometric-offer-enable"
          />
          <TextButton disabled={busy} label="Ahora no" onPress={dismiss} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: colors.scrim, flex: 1, justifyContent: "flex-end" },
  centered: { textAlign: "center" },
  grabber: {
    alignSelf: "center",
    backgroundColor: colors.band,
    borderRadius: 3,
    height: 5,
    width: 40,
  },
  sheet: {
    ...shadows.sheet,
    backgroundColor: colors.card,
    borderTopLeftRadius: radii.band,
    borderTopRightRadius: radii.band,
    gap: spacing.mdLg,
    paddingBottom: spacing.xxl + spacing.xxs,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.md,
  },
});
