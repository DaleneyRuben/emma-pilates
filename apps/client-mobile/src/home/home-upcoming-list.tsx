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
  RowLines,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { formatCivilDate } from "./home-format";

const shown = 3;

/**
 * 02T's «Después» (redesign, tablet Inicio; rule R21): her booked classes
 * after the one the page leads with, each with its drawing, the day and hour first, the class, then the
 * branch and the trainer; each row opens Mis reservas.
 */
export function HomeUpcomingList({
  bookings,
  nextSessionId,
  onOpen,
}: {
  bookings: readonly UpcomingBookingDto[];
  /** The class the page already leads with. */
  nextSessionId: string | undefined;
  onOpen: () => void;
}) {
  const booked = bookings
    .filter((item) => item.kind === "booking" && item.sessionId !== nextSessionId)
    .slice(0, shown);
  if (booked.length === 0) return null;
  return (
    <View testID="home-upcoming">
      <SectionTitle>Después</SectionTitle>
      <View style={styles.card}>
        <RowLines inset={48 + spacing.smLg}>
          {booked.map((item) => {
            const when = `${formatCivilDate(boliviaCivilDate(new Date(item.startsAt)))} · ${formatStartTime(item.startsAt)}`;
            const place = `${item.branchName} · ${item.trainerName}`;
            return (
              <Pressable
                key={item.sessionId}
                accessibilityLabel={`${when}, ${item.classTypeName}, ${place}`}
                accessibilityRole="button"
                onPress={onOpen}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <ClassThumb classType={item.classTypeName} />
                <View style={styles.texts}>
                  <Text variant="titulo-seccion">{when}</Text>
                  <Text variant="compacto-600">{item.classTypeName}</Text>
                  <Text variant="secundario">{place}</Text>
                </View>
                <Chevron flush size={16} />
              </Pressable>
            );
          })}
        </RowLines>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, overflow: "hidden" },
  pressed: { backgroundColor: colors.secondaryTint },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingVertical: spacing.md,
  },
  texts: { flex: 1, gap: 1, minWidth: 0 },
});
