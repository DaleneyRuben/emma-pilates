import { capacityLabel } from "@pilates/api-contracts";
import {
  Chevron,
  ClassThumb,
  formatStartTime,
  rosa,
  spacing,
  StatePill,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { rowPlaces } from "./free-places";

type Seats = { availableSeats: number; bookedCount: number; capacity: number };

/** FIX-090: «9 de 12 lugares», the booked places of the class, or «Lleno». */
export function seatsTag({ availableSeats, bookedCount, capacity }: Seats): string {
  if (availableSeats === 0) return "Lleno";
  return capacityLabel(bookedCount, capacity);
}

/** The row's places as words, for the row's spoken label (owner decision 3). */
export function placesWords(availableSeats: number): string {
  const places = rowPlaces(availableSeats);
  return "text" in places ? places.text : places.label;
}

function durationMinutes(startsAt: string, endsAt: string): number {
  return Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 60_000);
}

/**
 * A Session on Reservar (redesign C03, rule 16): the class's drawing, the
 * hour first, the class, «Trainer · 50 min», and at the end the free places
 * in words, or a label for the last place and a full class (owner decision 3),
 * with a chevron to the detail. Put the rows in a `ClassList`.
 */
export function SessionRow({
  accessibilityLabel,
  onPress,
  session,
  testID,
}: {
  accessibilityLabel: string;
  onPress: () => void;
  session: Seats & {
    classTypeName: string;
    endsAt: string;
    startsAt: string;
    trainerName: string;
  };
  testID?: string;
}) {
  const places = rowPlaces(session.availableSeats);
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      testID={testID}
    >
      <ClassThumb classType={session.classTypeName} />
      <View style={styles.texts}>
        <Text variant="titulo-lista">{formatStartTime(session.startsAt)}</Text>
        <Text variant="compacto-600">{session.classTypeName}</Text>
        <Text numberOfLines={1} variant="secundario">
          {`${session.trainerName} · ${durationMinutes(session.startsAt, session.endsAt)} min`}
        </Text>
      </View>
      {"text" in places ? (
        <Text variant="compacto-600">{places.text}</Text>
      ) : (
        <StatePill tone={places.tone}>{places.label}</StatePill>
      )}
      <Chevron size={16} strokeWidth={1.7} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { backgroundColor: rosa[50] },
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
