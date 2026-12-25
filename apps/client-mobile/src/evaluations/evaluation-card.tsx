import type { ClientEvaluationDto } from "@pilates/api-contracts";
import { colors, spacing, StatePill, surfaces, Text } from "@pilates/mobile-core";
import { Fragment } from "react";
import { StyleSheet, View } from "react-native";

import { evaluationDayAndTime } from "./evaluation-format";

/** «Anteriores» as rows between lines, flush with them, at the foot of C13 (follow-up 264). */
export function PastEvaluations({
  evaluations,
  label,
}: {
  evaluations: readonly ClientEvaluationDto[];
  label: (evaluation: ClientEvaluationDto) => string;
}) {
  return (
    <View style={styles.group}>
      {evaluations.map((evaluation, index) => (
        <Fragment key={evaluation.id}>
          {index === 0 ? null : <View style={styles.hairline} />}
          <View style={styles.row}>
            <Text style={styles.rowLabel} variant="cuerpo">
              {`${evaluationDayAndTime(evaluation.startsAt)} · ${evaluation.nutritionistName}`}
            </Text>
            <StatePill style={styles.state} testID="evaluation-past-state" tone="outline">
              {label(evaluation)}
            </StatePill>
          </View>
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 60,
    paddingVertical: spacing.md,
  },
  rowLabel: { flex: 1 },
  state: { alignSelf: "center" },
});
