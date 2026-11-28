import { colors, InlineError, spacing } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/**
 * The class detail footer's notice (C04k, C04r): a refused booking or the
 * week's classes used, in the soft box with its alert icon.
 */
export function FooterNotice({ children }: { children: string }) {
  return (
    <View style={styles.box} testID="session-footer-notice">
      <InlineError icon="alert">{children}</InlineError>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.primaryTint,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
});
