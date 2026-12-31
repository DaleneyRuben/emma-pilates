import type { TrainerRosterBookingDto } from "@pilates/api-contracts";
import { ClientFace, spacing, StatePill, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { AttendanceChoice, type AttendanceOutcome } from "../ui/attendance-choice";
import { PersonRow, personRowLine } from "../ui/person-row";

const isFirstClass = (booking: TrainerRosterBookingDto) => booking.classNumber === 1;

/** «12.ª clase»; undefined for a first class, which has its own note. */
function classOrdinal(booking: TrainerRosterBookingDto): string | undefined {
  return booking.classNumber === undefined || isFirstClass(booking)
    ? undefined
    : `${booking.classNumber}.ª clase`;
}

/** «Primera clase» or «12.ª clase» (redesign E-I05: no advice after it). */
const classLine = (booking: TrainerRosterBookingDto): string | undefined =>
  isFirstClass(booking) ? "Primera clase" : classOrdinal(booking);

/** «Quién viene» (E6 B, E-I05): her face, her class number, «Nueva» for a first class. */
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
      detail={classLine(booking)}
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

ComingRow.rowLine = personRowLine;

/** Board I05: «Nueva» is the list's one solid 600 state label. */
function NewPill() {
  return (
    <StatePill style={styles.newPill} testID="roster-new" tone="solid">
      Nueva
    </StatePill>
  );
}

/**
 * One Client while taking attendance (E6 A, redesign E-I06): «Asistió» /
 * «Faltó». One the front desk saw arrive says «· llegó a recepción» (E-I16).
 */
export function AttendanceRow({
  booking,
  disabled = false,
  fetcher,
  onChoose,
  outcome,
}: {
  booking: TrainerRosterBookingDto;
  /** The marks are on their way to the server. */
  disabled?: boolean;
  fetcher: typeof globalThis.fetch;
  onChoose: (outcome: AttendanceOutcome) => void;
  outcome: AttendanceOutcome | undefined;
}) {
  const line = [classLine(booking), booking.arrived === true ? "llegó a recepción" : undefined]
    .filter(Boolean)
    .join(" · ");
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
        {line === "" ? null : <Text variant="secundario">{line}</Text>}
      </View>
      <AttendanceChoice
        disabled={disabled}
        name={booking.clientName}
        onChoose={onChoose}
        outcome={outcome}
        testIDFor={(choice) => `roster-${choice}-${booking.bookingId}`}
      />
    </View>
  );
}

AttendanceRow.rowLine = 40 + spacing.md;

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xs, minWidth: 0 },
  newPill: { alignSelf: "center" },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.md,
  },
});
