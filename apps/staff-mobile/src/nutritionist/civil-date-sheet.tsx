import { Calendar, FormSheet, SheetHeading, TextButton } from "@pilates/mobile-core";

import { addCivilDays } from "./nutritionist-format";

const monthOf = (civilDate: string) => civilDate.slice(0, 7);

/**
 * A day picked on a month calendar in the sheet pattern (design principles
 * §2): «Desde», «Hasta» of the days-off request and the block's «Hasta
 * (opcional)». A tap on an allowed day picks it and closes the sheet; days
 * outside `[first, last]` are struck through and do nothing.
 */
export function CivilDateSheet({
  clearLabel,
  first,
  last,
  onClear,
  onClose,
  onPick,
  title,
  today,
  value,
  visible,
}: {
  /** A link that empties the field («Sin fecha de fin»). */
  clearLabel?: string;
  first: string;
  last: string;
  onClear?: () => void;
  onClose: () => void;
  onPick: (civilDate: string) => void;
  title: string;
  today: string;
  value: string | null;
  visible: boolean;
}) {
  const allowed = (day: string) => day >= first && day <= last;
  return (
    <FormSheet onClose={onClose} testID="civil-date-sheet" visible={visible}>
      <SheetHeading>{title}</SheetHeading>
      <Calendar
        firstMonth={monthOf(first)}
        isOff={(day) => !allowed(day)}
        lastMonth={monthOf(last)}
        onPressDay={(day) => {
          if (allowed(day)) onPick(day);
        }}
        rangeEnd={null}
        rangeStart={value}
        today={today}
      />
      {clearLabel === undefined || onClear === undefined ? null : (
        <TextButton label={clearLabel} onPress={onClear} />
      )}
    </FormSheet>
  );
}

/** The last day a calendar offers: a year ahead of `from`. */
export const yearAfter = (from: string) => addCivilDays(from, 365);
