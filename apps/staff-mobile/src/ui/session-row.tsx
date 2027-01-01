import { ClassRow, ExceptionPill, type StatePillTone } from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import { fullLabel, sessionCapacity, type SessionSeats } from "./capacity-text";

/**
 * A class on a staff list (Rosa Emma): the shared class row, the type bar and
 * the time in Lora, the class over one quiet line, and the places. Given its
 * `seats`, the row reads «3/8 reservas», notes «quedan 3 lugares» when three or
 * fewer are left, and wears «Llena» when full (redesign round 2, owner Q13).
 * Only an exception («Llena», «Ya reservada») takes a pill, in their place.
 * Put rows in a `ClassList`, or pass `standalone` for a row on its own card.
 */
export function SessionRow({
  accessibilityLabel,
  exception,
  exceptionTone,
  note,
  onPress,
  places,
  seats,
  selected,
  standalone = false,
  subtitle,
  tile = false,
  testID,
  time,
  title,
}: {
  accessibilityLabel?: string;
  exception?: string;
  /** Round 4 (E-I14): «Falta tomar asistencia» is a solid tag. */
  exceptionTone?: StatePillTone;
  /** A line of its own under the detail; `seats` fills it with «quedan 3 lugares». */
  note?: string;
  onPress?: () => void;
  places?: string;
  /** The class's places: they give the row its places, note and «Llena». */
  seats?: SessionSeats;
  selected?: boolean;
  standalone?: boolean;
  subtitle: string;
  /** A closed outlined card in a tablet grid (344q). */
  tile?: boolean;
  testID?: string;
  time: string;
  title: string;
}) {
  const capacity = seats === undefined ? undefined : sessionCapacity(seats);
  const pill = exception ?? (capacity?.full === true ? fullLabel : undefined);
  return (
    <ClassRow
      accessibilityLabel={accessibilityLabel}
      detail={subtitle}
      // R05: «Emma Vargas · 1 en espera» takes a second line before it is cut.
      detailLines={2}
      end={
        pill === undefined ? undefined : (
          <ExceptionPill style={styles.pill} tone={exceptionTone}>
            {pill}
          </ExceptionPill>
        )
      }
      note={note ?? (pill === undefined ? capacity?.note : undefined)}
      onPress={onPress}
      places={places ?? capacity?.places}
      selected={selected}
      standalone={standalone}
      testID={testID}
      tile={tile}
      time={time}
      title={title}
    />
  );
}

const styles = StyleSheet.create({
  // R05: «Llena» stands level with the class, as the arrow.
  pill: { alignSelf: "center" },
});
