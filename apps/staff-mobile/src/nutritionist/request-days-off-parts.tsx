import { formatListDate, type NutritionistAgendaEntryDto } from "@pilates/api-contracts";
import { colors, NoticeRow, radii, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import { bookedEvaluationLine } from "./days-off-copy";
import { clockTime } from "./nutritionist-format";

/** E-N11 «Desde» / «Hasta»: a white box with its name over the day, «Elegir» while empty. */
export function DayBox({
  label,
  onPress,
  value,
}: {
  label: string;
  onPress: () => void;
  value: string | null;
}) {
  const shown = value === null ? "Elegir" : formatListDate(value);
  return (
    <Pressable
      accessibilityLabel={`${label}: ${shown}`}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.box}
    >
      <Text variant="secundario">{label}</Text>
      <Text variant="cuerpo">{shown}</Text>
    </Pressable>
  );
}

/**
 * Under the form once both days are chosen: «No tienes evaluaciones en esos
 * días.» (E-N11), or the booked Evaluations and who tells the Clients (E-N11a).
 */
export function BookedPreview({ booked }: { booked: NutritionistAgendaEntryDto[] }) {
  if (booked.length === 0) {
    return (
      <NoticeRow
        bordered
        icon="check"
        message="Se aplican al instante."
        soft
        testID="days-off-free"
        title="No tienes evaluaciones en esos días."
      />
    );
  }
  return (
    <>
      <RowCard label="Estas evaluaciones están reservadas" testID="days-off-booked">
        {booked.map((entry) => (
          <View key={entry.evaluationId} style={styles.row}>
            <View style={styles.time}>
              <Text numberOfLines={1} variant="titulo-lista">
                {clockTime(entry.startsAt)}
              </Text>
              <Text variant="secundario">{`${entry.durationMinutes} min`}</Text>
            </View>
            <View style={styles.who}>
              <Text numberOfLines={1} variant="titulo-fila">
                {entry.clientName}
              </Text>
              <Text numberOfLines={1} variant="secundario">
                {bookedEvaluationLine(entry)}
              </Text>
            </View>
          </View>
        ))}
      </RowCard>
      <NoticeRow icon="info" message="Si lo aprueba, administración avisa a las clientas." />
    </>
  );
}

const styles = StyleSheet.create({
  // Board N11: white, a 1.5 pt 400 outline, radius 14, 72 tall.
  box: {
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.inset,
    borderWidth: 1.5,
    flex: 1,
    gap: spacing.xs,
    minHeight: 72,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.smLg,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.lg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  time: { flexShrink: 0, gap: spacing.xxs, width: 56 },
  who: { flex: 1, gap: 1, minWidth: 0 },
});
