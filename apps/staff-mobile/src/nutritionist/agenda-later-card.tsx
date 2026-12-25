import type { NutritionistAgendaEntryDto } from "@pilates/api-contracts";
import { joinedCard, spacing, surfaces, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { laterAppointmentMeta, laterAppointmentTime } from "./agenda-copy";

/**
 * A «Después» appointment (E5 B, board N01): the `titulo-lista` hour over its
 * length, the Client over the day and kind. No cancel (staff usability 2.5).
 * `joined` is one right under another: a single line between the two (344u).
 */
export function LaterAppointmentCard({
  entry,
  joined = false,
  today,
}: {
  entry: NutritionistAgendaEntryDto;
  joined?: boolean;
  today: string;
}) {
  const time = laterAppointmentTime(entry);
  const length = `${entry.durationMinutes} min`;
  const meta = laterAppointmentMeta(entry, today);
  return (
    <View style={[styles.card, joined && styles.joined]} testID="later-appointment">
      <View
        accessibilityLabel={`${time}, ${length}, ${entry.clientName}, ${meta}`}
        accessible
        style={styles.cardBody}
      >
        <View style={styles.timeColumn}>
          <Text numberOfLines={1} variant="hora-lista">
            {time}
          </Text>
          <Text variant="secundario">{length}</Text>
        </View>
        <View style={styles.who}>
          <Text variant="titulo-fila">{entry.clientName}</Text>
          <Text numberOfLines={1} variant="secundario">
            {meta}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, paddingVertical: spacing.md },
  cardBody: { alignItems: "center", flexDirection: "row", gap: spacing.lg },
  // The agenda sets them 12 apart.
  joined: joinedCard(spacing.md),
  // Board N01: a 56 pt column for the hour and its length.
  timeColumn: { flexShrink: 0, gap: spacing.xxs, minWidth: 60 },
  who: { flex: 1, gap: 1, minWidth: 0 },
});
