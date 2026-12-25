import { Pressable, StyleSheet, View } from "react-native";

import { dayChipLabel, formatSessionDate } from "../time/session-format";
import { FormSheet } from "../ui/form-sheet";
import { SheetHeading } from "../ui/sheet-header";
import { Text } from "../ui/text";
import { colors, spacing } from "../ui/tokens";

/**
 * S13 «Otra»: the days after a day strip, as a sheet of date chips. S13
 * reaches the 30 days a class can be cancelled ahead (walkthrough 23); the
 * booking strips (C03, S07) the booking window's later days (FIX-031,
 * follow-up 234). The shared sheet with its X, no «Cerrar» link (C03d,
 * E-R01c; design principles §2).
 */
export function OtherDateSheet({
  columns = 7,
  dates,
  onClose,
  onSelect,
  selected,
  dayVariant = "cifra",
  testIDPrefix,
  visible,
}: {
  /** 7 with 6 between them (C03d), or the staff's 4 with 8 (E-R01c). */
  columns?: 4 | 7;
  dates: readonly string[];
  /** The day number: `cifra` (24, E-R01c, E-D12d) or `titulo-lista` (18, the client's C03d). */
  dayVariant?: "cifra" | "titulo-lista";
  onClose: () => void;
  onSelect: (date: string) => void;
  selected: string;
  testIDPrefix: string;
  visible: boolean;
}) {
  const rows = Array.from({ length: Math.ceil(dates.length / columns) }, (_, row) =>
    dates.slice(row * columns, (row + 1) * columns),
  );
  const gap = { gap: columns === 4 ? spacing.sm : spacing.smd };
  return (
    <FormSheet onClose={onClose} testID="other-date-sheet" visible={visible}>
      <SheetHeading>Elige otra fecha</SheetHeading>
      <View style={gap}>
        {rows.map((row) => (
          <View key={row[0]} style={[styles.row, gap]}>
            {row.map((date) => {
              const { weekday, day } = dayChipLabel(date);
              const isSelected = date === selected;
              return (
                <Pressable
                  accessibilityLabel={formatSessionDate(`${date}T12:00:00.000Z`)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  key={date}
                  onPress={() => onSelect(date)}
                  style={[styles.day, isSelected && styles.selected]}
                  testID={`${testIDPrefix}-${date}`}
                >
                  <Text tone={isSelected ? "onDark" : "ink"} variant="pastilla">
                    {weekday}
                  </Text>
                  <Text tone={isSelected ? "onDark" : "ink"} variant={dayVariant}>
                    {day}
                  </Text>
                </Pressable>
              );
            })}
            {/* A short last row keeps its days as wide as the others. */}
            {Array.from({ length: columns - row.length }, (_, index) => (
              <View key={index} style={styles.blank} />
            ))}
          </View>
        ))}
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  blank: { flex: 1 },
  // White chips with a 400 outline on the white sheet; the chosen one 600.
  day: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    borderWidth: 1.5,
    flex: 1,
    height: 60,
    justifyContent: "center",
    minWidth: 0,
  },
  row: { flexDirection: "row" },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
});
