import { spacing, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { AttendanceChoice, type AttendanceOutcome } from "../ui/attendance-choice";

/**
 * E-N01a, N12, N13a: «¿Asistió Mariana?» with the «Asistió» / «Faltó» pair on
 * the Palo de rosa card, the glossary's pair drawn on dark.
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
      <AttendanceChoice
        disabled={disabled}
        name={name}
        onChoose={onChoose}
        outcome={outcome ?? undefined}
        testIDFor={(choice) => `evaluation-${choice}`}
        tone="onDark"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  question: { flexShrink: 1 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    justifyContent: "space-between",
    marginTop: spacing.xs,
  },
});
