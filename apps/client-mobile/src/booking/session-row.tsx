import {
  Chevron,
  ClassThumb,
  formatStartTime,
  radii,
  spacing,
  StatePill,
  Text,
  colors,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { rowPlaces } from "./free-places";

type Seats = { availableSeats: number; bookedCount: number; capacity: number };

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
  selected = false,
  session,
  testID,
}: {
  accessibilityLabel: string;
  onPress: () => void;
  /** Audit, 03T (rule 32): the class open beside the list, filled rosa profundo with white text. */
  selected?: boolean;
  session: Seats & {
    classTypeName: string;
    endsAt: string;
    startsAt: string;
    trainerName: string;
  };
  testID?: string;
}) {
  const places = rowPlaces(session.availableSeats);
  const tone = selected ? "onDark" : undefined;
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={selected ? { selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && !selected && styles.pressed,
        selected && styles.selected,
      ]}
      testID={testID}
    >
      <ClassThumb classType={session.classTypeName} />
      <View style={styles.texts}>
        <Text tone={tone} variant="hora-lista">
          {formatStartTime(session.startsAt)}
        </Text>
        <Text tone={tone} variant="compacto-600">
          {session.classTypeName}
        </Text>
        <Text numberOfLines={2} tone={tone} variant="secundario">
          {`${session.trainerName} · ${durationMinutes(session.startsAt, session.endsAt)} min`}
        </Text>
      </View>
      {"text" in places ? (
        <Text tone={tone} variant="compacto-600">
          {places.text}
        </Text>
      ) : (
        // Audit row 23: the label centred in the row, not at its first line.
        <StatePill
          style={styles.endPill}

          tone={selected ? "white" : places.tone}
        >
          {places.label}
        </StatePill>
      )}
      <Chevron
        flush={!selected}
        size={16}
        strokeWidth={1.7}
        tone={selected ? "onDark" : undefined}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  endPill: { alignSelf: "center" },
  pressed: { backgroundColor: colors.secondaryTint },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingVertical: spacing.smLg,
  },
  selected: {
    backgroundColor: colors.primary,
    borderRadius: radii.chosenRow,
    paddingHorizontal: spacing.lg,
  },
  texts: { flex: 1, gap: 1, minWidth: 0 },
});
