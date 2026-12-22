import type { EvaluationAvailabilityDto } from "@pilates/api-contracts";
import { spacing, surfaces, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { followingMonth, monthName, monthPhrase } from "./evaluation-format";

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

  return (
    <View style={plain ? usedMonthStyles.plain : usedMonthStyles.used}>
      <Text variant="titulo-fila">
        {`Ya usaste tu evaluación de ${usedMonth === undefined ? "este mes" : monthPhrase(usedMonth.month)}.`}
      </Text>
      {next !== null ? (
        <Text variant="cuerpo">{`Podrás agendar otra desde el 1 de ${monthName(next)}.`}</Text>
      ) : null}
    </View>
  );
}

export const usedMonthStyles = StyleSheet.create({
  // C13k4 (`mesUsado` inside): plain content of «¿Otra evaluación?», gap 8.
  plain: { gap: spacing.sm },
  // C13k4 (`sinHorarios` inside): plain content, gap 4.
  plainNoSlots: { gap: spacing.xs },
  // C13n, C13u: between flush lines (344s), its first line a row title.
  used: { ...surfaces.card, gap: spacing.smLg, paddingVertical: spacing.lg },
});
