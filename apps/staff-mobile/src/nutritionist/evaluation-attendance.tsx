import { colors, radii, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import type { AttendanceOutcome } from "../ui/attendance-choice";

const choices = [
  { outcome: "attended", label: "Asistió" },
  { outcome: "no_show", label: "Faltó" },
] as const;

/**
 * E-N01a, N12, N13a: «¿Asistió Mariana?» with the «Asistió» / «Faltó» pair on
 * the Palo de rosa card. The glossary's pair (ui/attendance-choice) drawn on
 * dark: white outlines, the chosen one filled white with rosa profundo words.
 */
export function EvaluationAttendance({
  disabled = false,
  name,
  onChoose,
  outcome,
  question,
}: {
  disabled?: boolean;
  /** The client's full name, for each pill's screen-reader label. */
  name: string;
  onChoose: (outcome: AttendanceOutcome) => void;
  outcome: AttendanceOutcome | null;
  question: string;
}) {
  return (
    <View style={styles.row} testID="evaluation-attendance">
      <Text style={styles.question} tone="onDark" variant="compacto-600">
        {question}
      </Text>
      <View style={styles.choices}>
        {choices.map((choice) => {
          const selected = outcome === choice.outcome;
          return (
            <Pressable
              accessibilityLabel={`${name}: ${choice.label}`}
              accessibilityRole="button"
              accessibilityState={{ disabled, selected }}
              disabled={disabled}
              key={choice.outcome}
              onPress={() => onChoose(choice.outcome)}
              style={[styles.choice, selected && styles.chosen]}
              testID={`evaluation-${choice.outcome}`}
            >
              <Text tone={selected ? "ink" : "onDark"} variant="pastilla">
                {choice.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Board N01a: 44 pt pills, 76 wide, a white 75 % outline, 6 apart.
  choice: {
    alignItems: "center",
    borderColor: "rgba(255,251,251,0.75)",
    borderRadius: radii.pill,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    minWidth: 76,
    paddingHorizontal: spacing.md,
  },
  choices: { flexDirection: "row", flexShrink: 0, gap: 6 },
  chosen: { backgroundColor: colors.onEmphasis, borderColor: colors.onEmphasis },
  question: { flexShrink: 1 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    justifyContent: "space-between",
    marginTop: spacing.xs,
  },
});
