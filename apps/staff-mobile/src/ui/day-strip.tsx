import {
  agendaDayChipLabel,
  chipStyles,
  colors,
  shadows,
  spacing,
  Text,
} from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

/** STA-044: a seventh of a narrow phone holds «dom» and «Otra» no larger than this. */
const tileTextScale = 1.1;

/**
 * The v2 week strip (S02, S07, S13, Horario): seven days share the width, so a
 * chip never clips (walkthrough 18). Today reads «Hoy»; the chosen day is Rosa
 * profundo with Crema words, the others Crema with an Arcilla outline (FIX-089).
 * `trailing` is an extra chip such as S13's «Otra». `counts` (E1 B) adds how
 * many classes each day holds under its number, «—» for none, blank while loading.
 * The weekday and the count are `pastilla`, the day number `numero-dia` on a
 * 58 pt tile (kit `tira-de-dias`); `tall` gives Cancelar una clase's 60 pt (E-D12).
 */
export function DayStrip({
  counts,
  dates,
  onSelect,
  outlined = false,
  selected,
  tall = false,
  testIDPrefix,
  today,
  trailing,
  unit = ["clase", "clases"],
}: {
  counts?: Readonly<Record<string, number | undefined>>;
  dates: readonly string[];
  onSelect: (date: string) => void;
  /** On its closed card: the thin outline of «Empieza» around each day (344u). */
  outlined?: boolean;
  selected: string;
  tall?: boolean;
  testIDPrefix: string;
  today: string;
  trailing?: ReactNode;
  /** What the counts count, singular and plural, for the screen reader. */
  unit?: readonly [string, string];
}) {
  return (
    <View style={[styles.strip, outlined && styles.outlinedStrip]} testID={`${testIDPrefix}-strip`}>
      {dates.map((date) => {
        const { weekday, day } = agendaDayChipLabel(date);
        const isSelected = date === selected;
        const label = date === today ? "Hoy" : weekday.toLowerCase();
        const count = counts?.[date];
        const tone = isSelected ? "onDark" : "ink";
        return (
          <Pressable
            accessibilityLabel={`${date === today ? "Hoy" : weekday} ${day}${countTail(count, unit)}`}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            key={date}
            onPress={() => onSelect(date)}
            style={[
              styles.chip,
              tall && styles.tallChip,
              chipStyles.box,
              styles.tile,
              outlined && styles.outlined,
              isSelected && chipStyles.boxSelected,
            ]}
            testID={`${testIDPrefix}-${date}`}
          >
            <Text maxFontSizeMultiplier={tileTextScale} tone={tone} variant="pastilla">
              {label}
            </Text>
            <Text tone={tone} variant="numero-dia">
              {day}
            </Text>
            {counts === undefined ? null : (
              <Text testID={`${testIDPrefix}-${date}-count`} tone={tone} variant="pastilla">
                {count === undefined ? " " : count === 0 ? "—" : String(count)}
              </Text>
            )}
          </Pressable>
        );
      })}
      {trailing}
    </View>
  );
}

function countTail(count: number | undefined, [one, many]: readonly [string, string]): string {
  if (count === undefined) return "";
  if (count === 0) return `, sin ${many}`;
  return count === 1 ? `, 1 ${one}` : `, ${count} ${many}`;
}

/** A chip the size of a day, for a strip's trailing action («Otra»). */
export function DayStripAction({
  accessibilityLabel,
  label,
  onPress,
  outlined = false,
  selected = false,
  tall = false,
  testID,
}: {
  accessibilityLabel: string;
  label: string;
  onPress: () => void;
  outlined?: boolean;
  selected?: boolean;
  /** The day tiles' `tall` (E-D12). */
  tall?: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[
        styles.chip,
        tall && styles.tallChip,
        chipStyles.box,
        styles.tile,
        outlined && styles.outlined,
        selected && chipStyles.boxSelected,
      ]}
      testID={testID}
    >
      {/* E-D12e: chosen, it shows the picked later day's number like a day tile. */}
      <Text
        maxFontSizeMultiplier={tileTextScale}
        tone={selected ? "onDark" : "ink"}
        variant={selected ? "numero-dia" : "pastilla"}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: "center",
    borderRadius: 14,
    flex: 1,
    gap: 1,
    justifyContent: "center",
    minHeight: 58,
    minWidth: 0,
    paddingVertical: spacing.smd,
  },
  outlined: { borderColor: colors.borderSoft, borderWidth: 1 },
  strip: { flexDirection: "row", flexGrow: 0, flexShrink: 0, gap: spacing.smd },
  // Inside a closed card (E-D12, E-H02, E-I01) the days stand 4 pt apart.
  outlinedStrip: { gap: spacing.xs },
  tallChip: { minHeight: 60, paddingVertical: 5 },
  // Rosa Emma: the days are white tiles lifted by the card shadow, no outline.
  tile: { ...shadows.card, borderWidth: 0 },
});
