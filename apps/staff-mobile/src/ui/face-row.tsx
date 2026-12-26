import { spacing, Text } from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

/**
 * An `IconRow` whose icon disc is a person's 40 px face (FIX-041, follow-up
 * 242: S08's «Instructora» row). Audit SB-09 (E-R03): the role is the quiet
 * `secundario` line under the name, nothing at the right.
 */
export function FaceRow({
  face,
  label,
  testID,
  value,
}: {
  face: ReactNode;
  label: string;
  testID?: string;
  value: string;
}) {
  return (
    <View style={styles.row} testID={testID}>
      {face}
      <View style={styles.text} testID="face-row-text">
        <Text variant="titulo-fila">{label}</Text>
        <Text variant="secundario">{value}</Text>
      </View>
    </View>
  );
}

FaceRow.rowLine = 40 + spacing.md;

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 56,
    paddingVertical: spacing.sm,
  },
  text: { flex: 1, flexDirection: "column", gap: 1, minWidth: 0 },
});
