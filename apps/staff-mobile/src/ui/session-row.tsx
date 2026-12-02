import { ClassRow, ExceptionPill } from "@pilates/mobile-core";

/**
 * A class on a staff list (Rosa Emma): the shared class row, the type bar and
 * the time in Lora, the class over one quiet line, and the places «N de M». Only
 * an exception («Completa», «Ya reservada») takes a pill, in their place.
 * Put rows in a `ClassList`, or pass `standalone` for a row on its own card.
 */
export function SessionRow({
  accessibilityLabel,
  exception,
  note,
  onPress,
  places,
  selected,
  standalone = false,
  subtitle,
  testID,
  time,
  title,
}: {
  accessibilityLabel?: string;
  exception?: string;
  /** «Quedan 3 lugares» on its own line (test session, item 4). */
  note?: string;
  onPress?: () => void;
  places?: string;
  selected?: boolean;
  standalone?: boolean;
  subtitle: string;
  testID?: string;
  time: string;
  title: string;
}) {
  return (
    <ClassRow
      accessibilityLabel={accessibilityLabel}
      detail={subtitle}
      end={exception === undefined ? undefined : <ExceptionPill>{exception}</ExceptionPill>}
      note={note}
      onPress={onPress}
      places={places}
      selected={selected}
      standalone={standalone}
      testID={testID}
      time={time}
      title={title}
    />
  );
}
