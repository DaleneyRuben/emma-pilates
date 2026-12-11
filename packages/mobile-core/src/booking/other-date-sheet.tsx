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
  dates,
  onClose,
  onSelect,
  selected,
  dayVariant = "cifra",
  testIDPrefix,
  visible,
}: {
  dates: readonly string[];
  /** The day number: `cifra` (24, E-R01c, E-D12d) or `titulo-lista` (18, the client's C03d). */
  dayVariant?: "cifra" | "titulo-lista";
  onClose: () => void;
  onSelect: (date: string) => void;
  selected: string;
  testIDPrefix: string;
  visible: boolean;
}) {
  return (
    <FormSheet onClose={onClose} testID="other-date-sheet" visible={visible}>
      <SheetHeading>Elige otra fecha</SheetHeading>
      <View style={styles.grid}>
        {dates.map((date) => {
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
      </View>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  // White chips with a 400 outline on the white sheet; the chosen one 600.
  day: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    borderWidth: 1.5,
    height: 60,
    justifyContent: "center",
    width: "13%",
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.smd },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
});
