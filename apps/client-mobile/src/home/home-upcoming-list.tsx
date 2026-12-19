import type { UpcomingBookingDto } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  Chevron,
  ClassThumb,
  formatStartTime,
  SectionTitle,
  spacing,
  surfaces,
  Text,
  colors,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { formatCivilDate } from "./home-format";

const shown = 3;

/**
 * 02T's «Tus próximas clases» (redesign, tablet Inicio): her next booked
 * classes, each with its drawing, the day and hour first, the class, then the
 * branch and the trainer; each row opens Mis reservas.
 */
export function HomeUpcomingList({
  bookings,
  onOpen,
}: {
  bookings: readonly UpcomingBookingDto[];
  onOpen: () => void;
}) {
  const booked = bookings.filter((item) => item.kind === "booking").slice(0, shown);
  if (booked.length === 0) return null;
  return (
    <View testID="home-upcoming">
      <SectionTitle>Tus próximas clases</SectionTitle>
      <View style={styles.card}>
        {booked.map((item, index) => {
          const when = `${formatCivilDate(boliviaCivilDate(new Date(item.startsAt)))} · ${formatStartTime(item.startsAt)}`;
          const place = `${item.branchName} · ${item.trainerName}`;
          return (
            <View key={item.sessionId}>
              {index > 0 ? <View style={styles.hairline} /> : null}
              <Pressable
                accessibilityLabel={`${when}, ${item.classTypeName}, ${place}`}
                accessibilityRole="button"
                onPress={onOpen}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <ClassThumb classType={item.classTypeName} />
                <View style={styles.texts}>
                  <Text variant="titulo-lista">{when}</Text>
                  <Text variant="compacto-600">{item.classTypeName}</Text>
                  <Text variant="secundario">{place}</Text>
                </View>
                <Chevron size={16} strokeWidth={1.7} />
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.md },
  pressed: { backgroundColor: colors.secondaryTint },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smLg,
  },
  texts: { flex: 1, gap: 1, minWidth: 0 },
});
