import type { EvaluationAvailabilityDto } from "@pilates/api-contracts";
import { radii, rosa, spacing, surfaces, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { evaluationDayAndTime, followingMonth, monthName, monthPhrase } from "./evaluation-format";

const nextUnusedMonth = (months: EvaluationAvailabilityDto["months"]): string | null => {
  const lastUsed = [...months].reverse().find((month) => month.status === "used");
  if (lastUsed === undefined) return null;
  const available = months.find(
    (month) => month.status === "available" && month.month > lastUsed.month,
  );
  return available?.month ?? followingMonth(lastUsed.month);
};

/** `plain` drops the card inside «¿Otra evaluación?», which is a card already (C13k4). */
export function UsedMonth({
  availability,
  plain = false,
}: {
  availability: EvaluationAvailabilityDto;
  plain?: boolean;
}) {
  const next = nextUnusedMonth(availability.months);
  const usedMonth = availability.months.find((month) => month.status === "used");
  const last = [...availability.months]
    .reverse()
    .find((month) => month.evaluation !== null)?.evaluation;

  return (
    <View style={plain ? usedMonthStyles.plain : usedMonthStyles.used}>
      <Text variant="titulo-fila">
        {`Ya usaste tu evaluación de ${usedMonth === undefined ? "este mes" : monthPhrase(usedMonth.month)}.`}
      </Text>
      {next !== null ? (
        <Text variant="cuerpo">
          {`Podrás agendar la de ${monthName(next)} desde el 1 de ${monthName(next)}.`}
        </Text>
      ) : null}
      {last ? (
        <View style={usedMonthStyles.lastCard}>
          <Text variant="etiqueta">Tu última evaluación</Text>
          <Text variant="titulo-fila">{evaluationDayAndTime(last.startsAt)}</Text>
        </View>
      ) : null}
    </View>
  );
}

export const usedMonthStyles = StyleSheet.create({
  // C13u, C13k4: the last Evaluation on a 50 inset with a 1px 100 rule, radius 14.
  lastCard: {
    backgroundColor: rosa[50],
    borderColor: rosa[100],
    borderRadius: radii.cell,
    borderWidth: 1,
    gap: spacing.xs,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  // C13k4 (`mesUsado` inside): plain content of «¿Otra evaluación?», gap 8.
  plain: { gap: spacing.sm },
  // C13k4 (`sinHorarios` inside): plain content, gap 4.
  plainNoSlots: { gap: spacing.xs },
  // Rosa Emma (C13n, C13u): a white card whose first line is a row title.
  used: { ...surfaces.card, gap: spacing.smLg, padding: spacing.lgXl },
});
