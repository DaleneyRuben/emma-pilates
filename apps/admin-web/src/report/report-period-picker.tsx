import { useId, useState, type ReactNode } from "react";
import { parseCivilDate } from "../components/form/civil-date";
import { CivilDateInput } from "../components/form/civil-date-input";
import { InlineError } from "../components/ui/inline-error";
import { Label } from "../components/ui/label";
import {
  segmentClass,
  segmentCurrentClass,
  segmentedBarClass,
} from "../components/ui/segmented";
import { cn } from "../lib/cn";
import { useIsNarrowViewport } from "../shell/use-media-query";
import { FilterChips } from "../components/ui/filter-chips";
import { periodOf, periodRange, type ReportPeriod } from "./report-period";
import type { ReportRange } from "./report-search";

function DateField({
  label,
  value,
  onChange,
  rangeStart,
  rangeEnd,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rangeStart?: string;
  rangeEnd?: string;
}) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <CivilDateInput
        id={id}
        value={value}
        onChange={onChange}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        align={rangeStart === undefined ? "start" : "end"}
      />
    </div>
  );
}

// The range fields keep what was typed; only an ordered pair reaches the
// address (and the reports).
function RangeFields({
  range,
  onChange,
}: {
  range: ReportRange;
  onChange: (range: ReportRange) => void;
}) {
  const [draft, setDraft] = useState(range);
  const [shown, setShown] = useState(range);
  if (shown.from !== range.from || shown.to !== range.to) {
    setShown(range);
    setDraft(range);
  }
  const backwards = draft.from > draft.to;
  const change = (next: ReportRange) => {
    setDraft(next);
    if (
      parseCivilDate(next.from) !== null &&
      parseCivilDate(next.to) !== null &&
      next.from <= next.to
    ) {
      onChange(next);
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-[200px_200px]">
        <DateField
          label="Desde"
          value={draft.from}
          onChange={(from) => change({ ...draft, from })}
          rangeEnd={draft.to}
        />
        <DateField
          label="Hasta"
          value={draft.to}
          onChange={(to) => change({ ...draft, to })}
          rangeStart={draft.from}
        />
      </div>
      {backwards ? (
        <InlineError>
          La fecha inicial no puede ser posterior a la final.
        </InlineError>
      ) : null}
    </div>
  );
}

type Chip = ReportPeriod | "custom";

const chips: { value: Chip; label: string }[] = [
  { value: "month", label: "Este mes" },
  { value: "quarter", label: "Últimos 3 meses" },
  { value: "half", label: "Últimos 6 meses" },
  { value: "custom", label: "Elegir fechas" },
];

/**
 * FIX-091 (W5 B): the period as one choice that ends today, a selector on the
 * laptop and chips on the phone (345), with the Branch beside it. «Elegir
 * fechas», or an address naming a range no choice is, shows Desde and Hasta.
 */
export function ReportPeriodPicker({
  range,
  today,
  onChange,
  children,
}: {
  range: ReportRange;
  today: string;
  onChange: (range: ReportRange) => void;
  /** The filter that shares the line. */
  children: ReactNode;
}) {
  const narrow = useIsNarrowViewport();
  const [choosing, setChoosing] = useState(false);
  const chosen: Chip = choosing
    ? "custom"
    : (periodOf(range, today) ?? "custom");
  const choose = (value: Chip | undefined) => {
    if (value === undefined) return;
    setChoosing(value === "custom");
    if (value !== "custom") onChange(periodRange(value, today));
  };
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-col gap-2.5 md:flex-row md:flex-wrap md:items-center">
        {narrow ? (
          <FilterChips<Chip>
            label="Período"
            value={chosen}
            options={chips}
            onChange={choose}
          />
        ) : (
          <div
            role="group"
            aria-label="Período"
            className={cn(segmentedBarClass, "w-[560px]")}
          >
            {chips.map((chip) => (
              <button
                key={chip.value}
                type="button"
                aria-pressed={chip.value === chosen}
                onClick={() => choose(chip.value)}
                className={cn(
                  segmentClass,
                  chip.value === chosen && segmentCurrentClass,
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex">{children}</div>
      </div>
      {chosen === "custom" ? (
        <RangeFields range={range} onChange={onChange} />
      ) : null}
    </div>
  );
}
