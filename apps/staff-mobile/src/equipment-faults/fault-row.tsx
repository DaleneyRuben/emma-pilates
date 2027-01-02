import type { EquipmentIssueDto } from "@pilates/api-contracts";
import { radii, colors, ExceptionPill, Glyph, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { faultOutcome, faultTitle, faultWhen } from "./fault-copy";

/**
 * E-H06, E-H10: a fault as a row of its card: what it is and when, what the
 * person wrote in two lines, who reported it, and «Fuera de servicio» or who
 * resolved it.
 */
export function FaultRow({
  issue,
  onPress,
  selected = false,
}: {
  issue: EquipmentIssueDto;
  onPress?: () => void;
  /** Rule 32: the fault open beside the list (H06T) is filled rosa profundo. */
  selected?: boolean;
}) {
  const tone = selected ? "onDark" : "ink";
  const outcome = faultOutcome(issue);
  const title = faultTitle(issue);
  return (
    <Pressable
      accessibilityLabel={`${title}, ${issue.description}`}
      accessibilityRole={onPress === undefined ? undefined : "button"}
      accessibilityState={selected ? { selected } : undefined}
      disabled={onPress === undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}
      testID={`fault-${issue.id}`}
    >
      <View style={styles.head}>
        {/* R11: a fault that opens says it in the links' rose. */}
        <Text
          style={styles.title}
          tone={onPress === undefined || selected ? tone : "link"}
          variant="titulo-fila"
        >
          {title}
        </Text>
        <Text tone={tone} variant="secundario">
          {faultWhen(issue.reportedAt)}
        </Text>
      </View>
      <Text numberOfLines={2} tone={tone} variant="cuerpo">
        {issue.description}
      </Text>
      <Text tone={tone} variant="secundario">{`Reportó ${issue.reportedByName}`}</Text>
      {outcome !== null ? (
        <View style={styles.outcome}>
          {issue.writtenOff ? null : (
            <Glyph color={colors.text} name="check" size={16} strokeWidth={1.6} />
          )}
          <Text variant="secundario">{outcome}</Text>
        </View>
      ) : issue.outOfService ? (
        <View style={styles.pill}>
          <ExceptionPill>Fuera de servicio</ExceptionPill>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: "baseline", flexDirection: "row", gap: spacing.sm },
  outcome: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
  pill: { alignItems: "flex-start" },
  pressed: { backgroundColor: colors.rowHover },
  row: { gap: spacing.xs, paddingVertical: spacing.md },
  selected: {
    backgroundColor: colors.primary,
    borderRadius: radii.chosenRow,
    paddingHorizontal: spacing.lg,
  },
  title: { flex: 1 },
});
