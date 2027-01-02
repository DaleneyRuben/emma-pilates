import { Modal, Pressable, StyleSheet, View } from "react-native";

import { PrimaryButton } from "./primary-button";
import { SheetTitle } from "./sheet-title";
import { Text } from "./text";
import { TextButton } from "./text-button";
import { colors, radii, spacing } from "./tokens";

type AlertCardProps = {
  actionLabel: string;
  /** The way out under the action; without one the action itself closes it. */
  dismissLabel?: string;
  message: string;
  onAction: () => void;
  /** The way out, a tap on the scrim and Android back. */
  onDismiss: () => void;
  title: string;
  visible: boolean;
};

/**
 * The brand's own alert (boards E-F01i and C18h7, `dialogo`), in place of the
 * system's: a white card in the middle of the veiled screen with the title,
 * one message, the solid action and the way out.
 */
export function AlertCard({
  actionLabel,
  dismissLabel,
  message,
  onAction,
  onDismiss,
  title,
  visible,
}: AlertCardProps) {
  return (
    <Modal
      animationType="fade"
      onRequestClose={onDismiss}
      supportedOrientations={["portrait", "landscape"]}
      testID="alert-card-modal"
      transparent
      visible={visible}
    >
      <View style={styles.room}>
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={onDismiss}
          style={[StyleSheet.absoluteFill, styles.scrim]}
          testID="alert-card-scrim"
        />
        <View accessibilityViewIsModal style={styles.card} testID="alert-card">
          <SheetTitle>{title}</SheetTitle>
          <Text variant="cuerpo">{message}</Text>
          <View style={styles.actions}>
            <PrimaryButton label={actionLabel} onPress={onAction} />
            {dismissLabel === undefined ? null : (
              <TextButton label={dismissLabel} onPress={onDismiss} style={styles.dismiss} />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  actions: { gap: spacing.sm, marginTop: spacing.sm },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.hero,
    gap: spacing.smLg,
    maxWidth: 342,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.xlSm,
    paddingTop: 22,
    width: "100%",
  },
  dismiss: { alignSelf: "center" },
  room: { alignItems: "center", flex: 1, justifyContent: "center", padding: spacing.xl },
  scrim: { backgroundColor: colors.scrim },
});
