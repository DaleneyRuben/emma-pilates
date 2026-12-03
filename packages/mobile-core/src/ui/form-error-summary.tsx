import { StyleSheet, View } from "react-native";

import { Glyph } from "./glyph";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

/** «Faltan N datos para guardar» (FormB, FIX-089); `action` names another verb. */
export function missingFieldsTitle(count: number, action = "guardar"): string {
  return count === 1 ? `Falta 1 dato para ${action}` : `Faltan ${count} datos para ${action}`;
}

/**
 * The box at the top of a form after a save with fields missing or wrong
 * (audit, kit `aviso` danger): a white strip outlined in Destructivo with the
 * alert icon, how many in `titulo-fila` and their labels in `cuerpo`, all in
 * Destructivo. The fields themselves are marked.
 */
export function FormErrorSummary({
  action,
  fields,
  title,
}: {
  /** The verb after «para», «guardar» unless told otherwise. */
  action?: string;
  fields: readonly string[];
  /** A screen's own line for the count, such as «Revisa 2 datos antes de seguir». */
  title?: (count: number) => string;
}) {
  if (fields.length === 0) return null;
  return (
    <View accessibilityRole="alert" style={styles.box} testID="form-error-summary">
      <Glyph
        color={colors.destructivo}
        name="alert"
        size={18}
        strokeWidth={1.7}
        testID="form-error-summary-icon"
      />
      <View style={styles.texts}>
        <Text tone="destructivo" variant="titulo-fila">
          {title === undefined ? missingFieldsTitle(fields.length, action) : title(fields.length)}
        </Text>
        <Text tone="destructivo" variant="cuerpo">
          {fields.join(" · ")}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: "flex-start",
    backgroundColor: colors.card,
    borderColor: colors.destructivo,
    borderRadius: radii.cell,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.smLg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  texts: { flex: 1, gap: spacing.xxs },
});
