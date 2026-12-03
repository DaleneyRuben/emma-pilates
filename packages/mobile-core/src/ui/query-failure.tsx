import { StyleSheet, View } from "react-native";

import { Glyph } from "./glyph";
import { PrimaryButton } from "./primary-button";
import { Text } from "./text";
import { colors, shadows, spacing } from "./tokens";

type QueryFailureProps = {
  label: string;
  onRetry: () => void;
};

/**
 * A screen's load failure (redesign, kit `states.cjs` error, rule 25): on the
 * ground at the top of the space under the header, the alert on a white disc,
 * what happened in `cuerpo`, centred, and «Reintentar» as the solid button
 * every screen board draws (the kit sample's outline loses to them).
 */
export function QueryFailure({ label, onRetry }: QueryFailureProps) {
  return (
    <View style={styles.area}>
      <View style={styles.block} testID="query-failure">
        <View style={styles.disc} testID="query-failure-disc">
          <Glyph color={colors.text} name="alert" size={30} strokeWidth={1.7} />
        </View>
        <Text accessibilityRole="alert" style={styles.label} variant="cuerpo">
          {label}
        </Text>
        <View style={styles.action}>
          <PrimaryButton label="Reintentar" onPress={onRetry} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  action: { alignSelf: "stretch", marginTop: spacing.sm },
  area: { flex: 1 },
  block: {
    alignItems: "center",
    gap: spacing.smLg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xl,
  },
  disc: {
    ...shadows.card,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 32,
    height: 64,
    justifyContent: "center",
    width: 64,
  },
  label: { textAlign: "center" },
});
