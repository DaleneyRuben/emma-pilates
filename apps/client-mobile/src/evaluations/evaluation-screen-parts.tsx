import type { ClientEvaluationDto, EvaluationAvailabilityDto } from "@pilates/api-contracts";
import { NoticeRow, spacing, surfaces, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { clockTime, evaluationDate } from "./evaluation-format";
import { UsedMonth, usedMonthStyles } from "./evaluation-used-month";

// "jueves 3 de septiembre, 16:00", read mid-sentence.
const turno = (instant: string) => {
  const date = evaluationDate(instant);
  return `${date.charAt(0).toLowerCase()}${date.slice(1)}, ${clockTime(instant)}`;
};

/**
 * The note over the turnos while she moves an Evaluation (follow-up 264): a
 * white card with the one sentence (C13v, round 2). The header's back leaves
 * the move, so the card has no «Volver».
 */
export function MovingBand({ evaluation }: { evaluation: ClientEvaluationDto }) {
  return (
    <View style={styles.band}>
      <Text variant="cuerpo">{`Cambias tu cita del ${turno(evaluation.startsAt)}.`}</Text>
    </View>
  );
}

/** C13 (`oferta`): her Plan's offer as the white aviso strip with the tag glyph. */
export function OfferCard({ offer }: { offer: string }) {
  return (
    <NoticeRow icon="tag" message={offer} strong style={styles.offer} testID="evaluation-offer" />
  );
}

export function NoSlots({
  availability,
  plain = false,
  showUsed,
}: {
  availability: EvaluationAvailabilityDto;
  /** Inside «¿Otra evaluación?», which is a card already (C13k4). */
  plain?: boolean;
  showUsed: boolean;
}) {
  if (showUsed) return <UsedMonth availability={availability} plain={plain} />;
  return (
    <View style={plain ? usedMonthStyles.plainNoSlots : usedMonthStyles.used}>
      <Text variant="titulo-fila">No hay horarios disponibles por ahora.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    ...surfaces.card,
    alignItems: "flex-start",
    gap: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  offer: {
    alignItems: "center",
    minHeight: 44,
    paddingHorizontal: spacing.smLg,
    paddingVertical: spacing.smLg,
  },
});
