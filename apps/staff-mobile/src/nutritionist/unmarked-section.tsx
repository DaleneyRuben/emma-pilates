import type { NutritionistAgendaEntryDto } from "@pilates/api-contracts";
import { Chevron, colors, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import { laterAppointmentTime, unmarkedRowMeta } from "./agenda-copy";

/**
 * Owner round 4 (E-N13, N13T): «Sin marcar» with its count at the top of Mi
 * agenda, a row per started evaluation with no mark; each opens it (N13a).
 * On a tablet the opened one is filled rosa profundo beside it (N13aT).
 */
export function UnmarkedSection({
  entries,
  onOpen,
  selectedId,
}: {
  entries: readonly NutritionistAgendaEntryDto[];
  onOpen: (entry: NutritionistAgendaEntryDto) => void;
  selectedId?: string;
}) {
  return (
    <View testID="unmarked-section">
      <View style={styles.title}>
        <Text accessibilityRole="header" variant="titulo-seccion">
          Sin marcar
        </Text>
        <View accessibilityLabel={`${entries.length} sin marcar`} accessible style={styles.count}>
          <Text allowFontScaling={false} tone="onDark" variant="pastilla">
            {String(entries.length)}
          </Text>
        </View>
      </View>
      <RowCard style={styles.list} testID="unmarked-list">
        {entries.map((entry) => (
          <UnmarkedRow
            entry={entry}
            key={entry.evaluationId}
            onOpen={onOpen}
            selected={entry.evaluationId === selectedId}
          />
        ))}
      </RowCard>
    </View>
  );
}

function UnmarkedRow({
  entry,
  onOpen,
  selected,
}: {
  entry: NutritionistAgendaEntryDto;
  onOpen: (entry: NutritionistAgendaEntryDto) => void;
  selected: boolean;
}) {
  const tone = selected ? "onDark" : "ink";
  const time = laterAppointmentTime(entry);
  const meta = unmarkedRowMeta(entry);
  return (
    <Pressable
      accessibilityLabel={`${entry.clientName}, ${meta}, ${time}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => onOpen(entry)}
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}
      testID={`unmarked-${entry.evaluationId}`}
    >
      <View style={styles.timeColumn}>
        <Text numberOfLines={1} tone={tone} variant="hora-lista">
          {time}
        </Text>
        <Text tone={tone} variant="secundario">{`${entry.durationMinutes} min`}</Text>
      </View>
      <View style={styles.who}>
        <Text tone={tone} variant="titulo-fila">
          {entry.clientName}
        </Text>
        <Text numberOfLines={1} tone={tone} variant="secundario">
          {meta}
        </Text>
      </View>
      <Chevron
        flush={!selected}
        size={16}
        strokeWidth={1.7}
        tone={selected ? "onDark" : "primary"}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Board N13: a 24 pt rosa profundo disc with the count, 8 after the title.
  count: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    height: 24,
    justifyContent: "center",
    minWidth: 24,
    paddingHorizontal: 7,
  },
  // Over the week, whose border is the line under the last row (344u).
  list: { borderBottomWidth: 0 },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.lg,
    minHeight: 64,
    paddingVertical: spacing.md,
  },
  // Filled, the row keeps its words 16 pt inside.
  selected: { backgroundColor: colors.primary, paddingHorizontal: spacing.lg },
  timeColumn: { flexShrink: 0, gap: spacing.xxs, minWidth: 60 },
  title: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
    paddingTop: spacing.smd,
  },
  who: { flex: 1, gap: 1, minWidth: 0 },
});
