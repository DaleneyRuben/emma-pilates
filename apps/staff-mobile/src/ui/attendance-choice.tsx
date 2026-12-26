import { chipStyles, colors, radii, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

export type AttendanceOutcome = "attended" | "no_show";

const choices = [
  { outcome: "attended", label: "Asistió" },
  { outcome: "no_show", label: "Faltó" },
] as const;

/**
 * Staff mark attendance with one pair (redesign round 2, glossary §3.7):
 * «Asistió» / «Faltó», 44 pt pills with the chosen one filled rosa profundo.
 * The trainer's roster (E-I06), the nutritionist's card (N01a) and the
 * administrator's attendance review (D41) share it. `onDark` draws it on the
 * Palo de rosa card: cacao outlines, the chosen one filled cacao (E-N12).
 */
export function AttendanceChoice({
  disabled = false,
  name,
  onChoose,
  outcome,
  testIDFor,
  tone = "light",
}: {
  disabled?: boolean;
  /** The client's name, for each pill's screen-reader label «Mariana Peña: Asistió». */
  name: string;
  onChoose: (outcome: AttendanceOutcome) => void;
  outcome: AttendanceOutcome | undefined;
  /** Each pill's test id, such as the roster's `roster-attended-<bookingId>`. */
  testIDFor?: (outcome: AttendanceOutcome) => string;
  tone?: "light" | "onDark";
}) {
  const dark = tone === "onDark";
  return (
    <View style={dark ? styles.darkChoices : styles.choices}>
      {choices.map((choice) => {
        const selected = outcome === choice.outcome;
        return (
          <Pressable
            accessibilityLabel={`${name}: ${choice.label}`}
            accessibilityRole="button"
            accessibilityState={disabled ? { disabled, selected } : { selected }}
            disabled={disabled}
            key={choice.outcome}
            onPress={() => onChoose(choice.outcome)}
            style={
              dark
                ? [styles.darkChoice, selected && styles.darkChosen]
                : [chipStyles.box, selected && chipStyles.boxSelected, styles.choice]
            }
            testID={testIDFor?.(choice.outcome)}
          >
            <Text
              tone={selected ? "onDark" : dark ? "onRose" : "ink"}
              variant={dark ? "compacto-600" : "pastilla"}
            >
              {choice.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  // Board E-I06: 44 pt pills with a 1 pt outline and 10 pt sides.
  choice: {
    alignItems: "center",
    borderRadius: radii.pill,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    minWidth: 58,
    paddingHorizontal: spacing.smLg,
  },
  choices: { flexDirection: "row", gap: spacing.smd },
  // 1.7.0 on the rose card: 44 pt pills, 76 wide, a rosa cacao outline, 6 apart.
  darkChoice: {
    alignItems: "center",
    borderColor: colors.onEmphasis,
    borderRadius: radii.pill,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    minWidth: 76,
    paddingHorizontal: spacing.md,
  },
  darkChoices: { flexDirection: "row", flexShrink: 0, gap: 6 },
  darkChosen: { backgroundColor: colors.onEmphasis },
});
