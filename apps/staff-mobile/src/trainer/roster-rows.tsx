import type { TrainerRosterBookingDto } from "@pilates/api-contracts";
import {
  chipStyles,
  ClientFace,
  radii,
  spacing,
  StatePill,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { PersonRow } from "../ui/person-row";

export type AttendanceOutcome = "attended" | "no_show";

const isFirstClass = (booking: TrainerRosterBookingDto) => booking.classNumber === 1;

/** «12.ª clase»; undefined for a first class, which has its own note. */
function classOrdinal(booking: TrainerRosterBookingDto): string | undefined {
  return booking.classNumber === undefined || isFirstClass(booking)
    ? undefined
    : `${booking.classNumber}.ª clase`;
}

/** How many of the roster come to their first class (E6 B). */
export const countNewClients = (bookings: readonly TrainerRosterBookingDto[]): number =>
  bookings.filter(isFirstClass).length;

/** «Quién viene» (E6 B): her face, her class number, a note for a first class. */
export function ComingRow({
  booking,
  fetcher,
}: {
  booking: TrainerRosterBookingDto;
  fetcher: typeof globalThis.fetch;
}) {
  const first = isFirstClass(booking);
  return (
    <PersonRow
      detail={first ? "Primera clase: explícale el método" : classOrdinal(booking)}
      face={
        <ClientFace
          fetcher={fetcher}
          name={booking.clientName}
          photo={booking.clientPhoto}
          size={40}
        />
      }
      name={booking.clientName}
      testID={`roster-coming-${booking.bookingId}`}
      trailing={first ? <NewPill /> : undefined}
    />
  );
}

/** Board I05: «Nueva» is the list's one solid 600 state label. */
function NewPill() {
  return (
    <StatePill style={styles.newPill} testID="roster-new" tone="solid">
      Nueva
    </StatePill>
  );
}

const choices = [
  { outcome: "attended", label: "Vino" },
  { outcome: "no_show", label: "No vino" },
] as const;

/** One Client while taking attendance (E6 A): «Vino» / «No vino». */
export function AttendanceRow({
  booking,
  fetcher,
  onChoose,
  outcome,
}: {
  booking: TrainerRosterBookingDto;
  fetcher: typeof globalThis.fetch;
  onChoose: (outcome: AttendanceOutcome) => void;
  outcome: AttendanceOutcome | undefined;
}) {
  const ordinal = classOrdinal(booking);
  return (
    <View style={styles.row} testID={`roster-attendance-${booking.bookingId}`}>
      <ClientFace
        fetcher={fetcher}
        name={booking.clientName}
        photo={booking.clientPhoto}
        size={40}
      />
      <View style={styles.body}>
        <Text variant="titulo-fila">{booking.clientName}</Text>
        {/* Audit SF-06 (E-I06): the class number is a plain quiet line, no tag. */}
        {isFirstClass(booking) ? <Text variant="secundario">Primera clase</Text> : null}
        {ordinal === undefined ? null : <Text variant="secundario">{ordinal}</Text>}
      </View>
      <View style={styles.choices}>
        {choices.map((choice) => {
          const selected = outcome === choice.outcome;
          return (
            <Pressable
              accessibilityLabel={`${booking.clientName}: ${choice.label}`}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              key={choice.outcome}
              onPress={() => onChoose(choice.outcome)}
              style={[chipStyles.box, selected && chipStyles.boxSelected, styles.choice]}
              testID={`roster-${choice.outcome}-${booking.bookingId}`}
            >
              <Text tone={selected ? "onDark" : "ink"} variant="pastilla">
                {choice.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xs, minWidth: 0 },
  // Audit SF-06 (E-I06): 44 pt pills with a 1 pt outline and 10 pt sides.
  choice: {
    alignItems: "center",
    borderRadius: radii.pill,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    minWidth: 58,
    paddingHorizontal: spacing.smLg,
  },
  choices: { flexDirection: "row", gap: spacing.smd },
  newPill: { alignSelf: "center" },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
});
