import { formatListDate } from "@pilates/api-contracts";
import {
  type BookingClosure,
  addCivilDays,
  Calendar,
  ConfirmationSheet,
  NoticeRow,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";

import { canBookFromLine } from "./health-pause-copy";

const monthOf = (day: string) => day.slice(0, 7);
const useThisDay = "Usar esta fecha";
/** How far the arrows go either way: a pause is weeks, seldom months. */
const reach = 366;

/** The latest of the days given, or null with none. */
const latest = (...days: (string | null)[]) =>
  days.reduce((last, day) => (day !== null && (last === null || day > last) ? day : last), null);

type SheetProps = {
  onClose: () => void;
  onUse: (day: string) => void;
  picked: string | null;
  today: string;
};

function DaySheet({
  firstMonth,
  foot,
  isOff,
  lastMonth,
  onClose,
  onTouch,
  onUse,
  picked,
  rangeStart,
  title,
  today,
}: Omit<SheetProps, "onUse"> & {
  firstMonth: string;
  foot: ReactNode;
  isOff: (day: string) => boolean;
  lastMonth: string;
  onTouch: (day: string) => void;
  onUse: () => void;
  rangeStart: string | null;
  title: string;
}) {
  const [initialMonth] = useState(() => {
    const wanted = monthOf(picked ?? latest(rangeStart, today) ?? today);
    return wanted < firstMonth ? firstMonth : wanted > lastMonth ? lastMonth : wanted;
  });
  return (
    <ConfirmationSheet
      confirmDisabledReason={picked === null ? useThisDay : undefined}
      confirmLabel={useThisDay}
      onConfirm={onUse}
      onDismiss={onClose}
      title={title}
      tone="primary"
      visible
    >
      <View style={styles.calendar} testID="health-pause-calendar">
        <Calendar
          firstMonth={firstMonth}
          initialMonth={initialMonth}
          isOff={isOff}
          lastMonth={lastMonth}
          onPressDay={onTouch}
          rangeEnd={picked}
          rangeStart={rangeStart ?? picked}
          today={today}
        />
      </View>
      {foot}
    </ConfirmationSheet>
  );
}

/**
 * E-C18a, E-C18d, E-C18e: the first day in pause. The days up to her last
 * class are struck, and for the coordinator those before her sixty days;
 * touching one of these says who may start it there.
 */
export function FirstDaySheet({
  earliestStartsOn,
  lastAttendedOn,
  onUse,
  picked: given,
  today,
  ...sheet
}: SheetProps & { earliestStartsOn: string | null; lastAttendedOn: string | null }) {
  const [picked, setPicked] = useState(given);
  const [tooEarly, setTooEarly] = useState(false);
  const attended = (day: string) => lastAttendedOn !== null && day <= lastAttendedOn;
  const early = (day: string) => earliestStartsOn !== null && day < earliestStartsOn;
  const from = latest(lastAttendedOn, earliestStartsOn) ?? addCivilDays(today, -reach);
  return (
    <DaySheet
      {...sheet}
      firstMonth={monthOf(from < today ? from : today)}
      foot={
        tooEarly && earliestStartsOn !== null ? (
          <NoticeRow
            icon="info"
            message={`Antes del ${formatListDate(earliestStartsOn)}, solo la administradora puede empezarla.`}
          />
        ) : lastAttendedOn === null ? null : (
          <Text variant="cuerpo">{`Vino por última vez el ${formatListDate(lastAttendedOn)}.`}</Text>
        )
      }
      isOff={(day) => attended(day) || early(day)}
      lastMonth={monthOf(addCivilDays(today, reach))}
      onTouch={(day) => {
        setTooEarly(early(day) && !attended(day));
        if (!attended(day) && !early(day)) setPicked(day);
      }}
      onUse={() => {
        if (picked !== null) onUse(picked);
      }}
      picked={picked}
      rangeStart={null}
      title="Primer día en pausa"
      today={today}
    />
  );
}

/** E-C18b: the last day in pause, yesterday at the earliest, and when she is back. */
export function LastDaySheet({
  closure,
  onUse,
  picked: given,
  startsOn,
  today,
  ...sheet
}: SheetProps & { closure: BookingClosure | null; startsOn: string | null }) {
  const [picked, setPicked] = useState(given);
  const back = picked === null ? undefined : canBookFromLine(picked, closure);
  const from = latest(startsOn, addCivilDays(today, -1)) ?? today;
  return (
    <DaySheet
      {...sheet}
      firstMonth={monthOf(startsOn === null || startsOn > from ? from : startsOn)}
      foot={back === undefined ? null : <Text variant="cuerpo">{`${back}.`}</Text>}
      isOff={(day) => day < from}
      lastMonth={monthOf(addCivilDays(from, reach))}
      onTouch={(day) => {
        if (day >= from) setPicked(day);
      }}
      onUse={() => {
        if (picked !== null) onUse(picked);
      }}
      picked={picked}
      rangeStart={startsOn}
      title="Último día en pausa"
      today={today}
    />
  );
}

const styles = StyleSheet.create({
  // E-C18a, as E-D32g: the calendar is a closed card.
  calendar: {
    ...surfaces.outlined,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.smLg,
    paddingTop: spacing.xs,
  },
});
