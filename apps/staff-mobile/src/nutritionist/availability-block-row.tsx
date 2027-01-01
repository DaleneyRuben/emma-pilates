import { type AvailabilityBlockDto, formatListDate } from "@pilates/api-contracts";
import { Chevron, colors, radii, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { addCivilDays, displayTime, weekdayName, weekdayTag } from "./nutritionist-format";

export const blockRange = (block: AvailabilityBlockDto): string =>
  `${weekdayName(block.weekday)}, ${displayTime(block.startsAtLocal)} – ${displayTime(block.endsAtLocal)}`;

const bookedLabel = (count: number): string => {
  if (count === 0) return "sin reservas";
  return count === 1 ? "1 reservado" : `${count} reservados`;
};

/** E-N05: «Achumani · 5 turnos · 1 reservado», the branch always first. */
export const blockDetail = (block: AvailabilityBlockDto): string =>
  `${block.branchName} · ${block.slotsPerWeek} ${block.slotsPerWeek === 1 ? "turno" : "turnos"} · ${bookedLabel(block.upcomingBookedCount)}`;

// A block only carries a date line when it starts later or has an end.
export const blockDateLine = (block: AvailabilityBlockDto, today: string): string | null => {
  const from = block.effectiveFrom > today ? formatListDate(block.effectiveFrom) : null;
  // effectiveUntil is exclusive, so the last day is the one before it.
  const until =
    block.effectiveUntil === null ? null : formatListDate(addCivilDays(block.effectiveUntil, -1));
  if (from !== null && until !== null) return `Desde el ${from} · hasta el ${until}`;
  if (from !== null) return `Desde el ${from}`;
  if (until !== null) return `Hasta el ${until}`;
  return null;
};

/** One weekly block (E-N05); on a tablet the chosen one is filled rosa profundo, no chevron (N05T). */
export function AvailabilityBlockRow({
  block,
  onPress,
  selected,
  tablet,
  today,
}: {
  block: AvailabilityBlockDto;
  onPress: () => void;
  selected: boolean;
  tablet: boolean;
  today: string;
}) {
  const dates = blockDateLine(block, today);
  const tone = selected ? "onDark" : undefined;
  return (
    <Pressable
      accessibilityLabel={`Editar horario ${blockRange(block)}`}
      accessibilityRole="button"
      accessibilityState={tablet ? { selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}
    >
      <View style={styles.tag}>
        <Text tone={tone} variant="titulo-fila">
          {weekdayTag(block.weekday)}
        </Text>
      </View>
      <View style={styles.body}>
        <Text tone={tone} variant="titulo-fila">
          {`${displayTime(block.startsAtLocal)} – ${displayTime(block.endsAtLocal)}`}
        </Text>
        <Text numberOfLines={1} tone={tone} variant="secundario">
          {blockDetail(block)}
        </Text>
        {dates === null ? null : (
          <Text numberOfLines={1} tone={tone} variant="secundario">
            {dates}
          </Text>
        )}
      </View>
      {selected ? null : <Chevron flush size={16} tone="muted" />}
    </Pressable>
  );
}

AvailabilityBlockRow.rowLine = 40 + spacing.md;

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xxs },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.md,
  },
  // Filled, the row keeps its words 16 pt inside.
  selected: {
    backgroundColor: colors.primary,
    borderRadius: radii.chosenRow,
    paddingHorizontal: spacing.lg,
  },
  // FIX-089: the weekday is a word in weight, with no tinted disc behind it.
  tag: { justifyContent: "center", width: 40 },
});
