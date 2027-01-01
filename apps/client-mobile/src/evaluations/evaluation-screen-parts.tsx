import type { ClientEvaluationDto } from "@pilates/api-contracts";
import {
  illustrations,
  NoticeRow,
  spacing,
  StateScreen,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { clockTime, evaluationDate } from "./evaluation-format";

// "jueves 3 de septiembre, 16:00", read mid-sentence.
const dayAndHour = (instant: string) => {
  const date = evaluationDate(instant);
  return `${date.charAt(0).toLowerCase()}${date.slice(1)}, ${clockTime(instant)}`;
};

/**
 * The note over the times while she moves an Evaluation (follow-up 264): a
 * block with the one sentence (C13v, round 2). The header's back leaves
 * the move, so the block has no «Volver».
 */
export function MovingBand({ evaluation }: { evaluation: ClientEvaluationDto }) {
  return (
    <View style={styles.band}>
      <Text variant="cuerpo">{`Cambias tu evaluación del ${dayAndHour(evaluation.startsAt)}.`}</Text>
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
  plain = false,
}: {
  /** Inside «¿Otra evaluación?», which is a card already (C13k4). */
  plain?: boolean;
}) {
  const title = "No hay horarios por ahora.";
  // C13n: an empty screen's drawing and its sentence, centred (rule R15).
  if (!plain) {
    return (
      <StateScreen
        flush
        illustration={illustrations.empty}
        layout="ground"
        testID="evaluation-no-slots"
        title={title}
      />
    );
  }
  return (
    <View style={styles.plainNoSlots}>
      <Text variant="titulo-fila">{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  band: {
    ...surfaces.card,
    alignItems: "flex-start",
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  // C13k4 (`sinHorarios` inside): plain content, gap 4.
  plainNoSlots: { gap: spacing.xs },
  offer: {
    alignItems: "center",
    minHeight: 44,
    paddingHorizontal: spacing.smLg,
    paddingVertical: spacing.smLg,
  },
});
