import type { NutritionistAgendaEntryDto } from "@pilates/api-contracts";
import { spacing, surfaces, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { laterAppointmentMeta, laterAppointmentTime } from "./agenda-copy";

/**
 * A «Después» appointment (E5 B, board N01): the `titulo-lista` hour over its
 * length, the Client over the day and kind. No cancel (staff usability 2.5).
 */
export function LaterAppointmentCard({
  entry,
  today,
}: {
  entry: NutritionistAgendaEntryDto;
  today: string;
}) {
  const time = laterAppointmentTime(entry);
  return (
    <View style={styles.card}>
      <View accessibilityLabel={`${time} ${entry.clientName}`} accessible style={styles.cardBody}>
        <View style={styles.timeColumn}>
          <Text numberOfLines={1} variant="titulo-lista">
            {time}
          </Text>
          <Text variant="secundario">{`${entry.durationMinutes} min`}</Text>
        </View>
        <View style={styles.who}>
          <Text variant="titulo-fila">{entry.clientName}</Text>
          <Text numberOfLines={1} variant="secundario">
            {laterAppointmentMeta(entry, today)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, paddingHorizontal: spacing.mdLg, paddingVertical: spacing.md },
  cardBody: { alignItems: "center", flexDirection: "row", gap: spacing.lg },
  // Board N01: a 56 pt column for the hour and its length.
  timeColumn: { flexShrink: 0, gap: spacing.xxs, width: 56 },
  who: { flex: 1, gap: 1, minWidth: 0 },
});
