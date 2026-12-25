import type { FreezeReviewDto } from "@pilates/api-contracts";
import { Chevron, ClientFace, colors, radii, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { freezeDays, freezeRange } from "./freeze-format";

/**
 * A freeze in the Pausas list: the Client's face and name over the
 * dates and days, which wrap rather than truncate, then a second quiet line
 * (the reason, or how it was decided). `PersonRow` keeps a single ellipsized
 * line, which cut the dates (walkthrough finding 52); this mirrors its look.
 */
export function FreezeRow({
  accessibilityLabel,
  freeze,
  note,
  onPress,
  selected = false,
}: {
  accessibilityLabel: string;
  freeze: FreezeReviewDto;
  note: string;
  onPress: () => void;
  /** Rule 32: the request open beside the list is filled rosa profundo. */
  selected?: boolean;
}) {
  const tone = selected ? "onDark" : "ink";
  const fetcher = useStaffFetcher();
  const period = `${freezeRange(freeze.startsOn, freeze.endsOn)} · ${freezeDays(freeze.startsOn, freeze.endsOn)}`;
  return (
    <Pressable
      accessibilityHint={`${period} · ${note}`}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={selected ? { selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}
    >
      <ClientFace fetcher={fetcher} name={freeze.clientName} photo={freeze.clientPhoto} size={40} />
      <View style={styles.body}>
        <Text tone={tone} variant="titulo-fila">
          {freeze.clientName}
        </Text>
        <Text tone={tone} variant="secundario">
          {period}
        </Text>
        <Text ellipsizeMode="tail" numberOfLines={2} tone={tone} variant="secundario">
          {note}
        </Text>
      </View>
      {selected ? null : <Chevron flush size={16} strokeWidth={1.5} tone="muted" />}
    </Pressable>
  );
}

FreezeRow.rowLine = 40 + spacing.md;

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xxs },
  pressed: { opacity: 0.7 },
  // Filled, the row keeps its words 16 pt inside.
  selected: {
    backgroundColor: colors.primary,
    borderRadius: radii.chosenRow,
    paddingHorizontal: spacing.lg,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
});
