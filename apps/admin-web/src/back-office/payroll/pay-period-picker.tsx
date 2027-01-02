import { formatListDate } from "@pilates/api-contracts";
import { useIsNarrowViewport } from "../../shell/use-media-query";
import { cn } from "../../lib/cn";
import { ChevronLeft, ChevronRight } from "../../components/ui/icons";
import { CivilDateInput } from "../../components/form/civil-date-input";
import { Button } from "../../components/ui/button";
import { fieldMessageClass } from "../../components/form/form";
import { Label } from "../../components/ui/label";
import {
  addDays,
  addMonths,
  boliviaMonth,
  boliviaToday,
  formatMonth,
  weekStartOf,
} from "../../lib/bolivia-time";
import {
  otherPeriodSearch,
  searchFor,
  windowOf,
  type PayStatementsSearch,
} from "./pay-period-search";

/** A round arrow with the rose line of the small buttons. */
const arrowClass = "rounded-full border border-borde-fuerte";

const capitalized = (text: string) =>
  text.charAt(0).toLocaleUpperCase("es") + text.slice(1);

const stepNames = {
  day: ["Día anterior", "Día siguiente"],
  week: ["Semana anterior", "Semana siguiente"],
  month: ["Mes anterior", "Mes siguiente"],
} as const;

function PeriodStepper({
  names,
  label,
  shortLabel,
  atLatest,
  onStep,
}: {
  names: readonly [string, string];
  label: string;
  /** A day or a week, across the phone. */
  shortLabel?: string;
  atLatest: boolean;
  onStep: (step: -1 | 1) => void;
}) {
  const phone = useIsNarrowViewport();
  return (
    <div
      className={cn(
        "flex items-center gap-2",
        shortLabel !== undefined && "max-md:w-full",
      )}
    >
      <Button
        variant="neutral"
        size="icon"
        aria-label={names[0]}
        className={arrowClass}
        onClick={() => onStep(-1)}
      >
        <ChevronLeft size={18} aria-hidden="true" />
      </Button>
      <p
        aria-live="polite"
        className={cn(
          "text-center text-texto",
          shortLabel === undefined
            ? "tipo-titulo-seccion"
            : "max-md:flex-1 max-md:tipo-valor md:tipo-titulo-seccion",
        )}
      >
        {shortLabel !== undefined && phone ? shortLabel : label}
      </p>
      <Button
        variant="neutral"
        size="icon"
        aria-label={names[1]}
        className={arrowClass}
        disabled={atLatest}
        onClick={() => onStep(1)}
      >
        <ChevronRight size={18} aria-hidden="true" />
      </Button>
    </div>
  );
}

/**
 * BKO-009, FIX-084 (Sueldos B): one control, «‹ Noviembre de 2026 ›», with
 * «Otro período» for a range of days (both included, typed `dd/mm/aaaa`).
 * A day or a week opened by its address still steps with arrows; every
 * other period goes back to its month with «Volver al mes».
 */
export function PayPeriodPicker({
  search,
  onChange,
}: {
  search: PayStatementsSearch;
  onChange: (search: PayStatementsSearch) => void;
}) {
  const today = boliviaToday();
  const shown = windowOf(search, today);
  const step = (direction: -1 | 1) => {
    if (shown.kind === "month") {
      onChange({ month: addMonths(search.month, direction) });
    } else if (shown.kind === "day" || shown.kind === "week") {
      const date = addDays(
        shown.date,
        direction * (shown.kind === "day" ? 1 : 7),
      );
      onChange({ month: date.slice(0, 7), period: shown.kind, date });
    }
  };
  const atLatest =
    shown.kind === "month"
      ? search.month >= boliviaMonth()
      : shown.kind === "week"
        ? shown.date >= weekStartOf(today)
        : shown.date >= today;
  const setRange = (end: "from" | "to", value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
    const range = { from: shown.from, to: shown.to, [end]: value };
    onChange({ month: range.from.slice(0, 7), period: "range", ...range });
  };
  const otherPeriod = () => onChange(otherPeriodSearch(search, today));

  const stepper =
    shown.kind === "range" ? null : (
      <PeriodStepper
        names={stepNames[shown.kind]}
        label={shown.kind === "month" ? formatMonth(search.month) : shown.label}
        shortLabel={
          shown.kind === "week"
            ? `${capitalized(formatListDate(shown.date))} – ${formatListDate(addDays(shown.date, 6))}`
            : shown.kind === "day"
              ? capitalized(formatListDate(shown.date))
              : undefined
        }
        atLatest={atLatest}
        onStep={step}
      />
    );
  if (shown.kind === "month") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {stepper}
        <Button variant="neutral" size="sm" onClick={otherPeriod}>
          Otro período
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-col items-start gap-3 md:flex-row md:flex-wrap md:items-end md:justify-between">
      <Button
        variant="neutral"
        size="sm"
        onClick={() => onChange(searchFor("month", search, today))}
      >
        Volver al mes
      </Button>
      {stepper ?? (
        <div className="flex flex-col gap-1.5 max-md:w-full">
          <div className="fila-de-campos md:[--campo:180px]">
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor="pay-period-from">Desde</Label>
              <CivilDateInput
                id="pay-period-from"
                value={shown.from}
                rangeEnd={shown.to}
                onChange={(value) => setRange("from", value)}
              />
            </div>
            <div className="flex min-w-0 flex-col gap-1.5">
              <Label htmlFor="pay-period-to">Hasta</Label>
              <CivilDateInput
                id="pay-period-to"
                value={shown.to}
                rangeStart={shown.from}
                align="end"
                aria-invalid={shown.query === null}
                aria-describedby={
                  shown.query === null ? "pay-period-to-error" : undefined
                }
                onChange={(value) => setRange("to", value)}
              />
              {shown.query === null ? (
                <p
                  id="pay-period-to-error"
                  role="alert"
                  className={fieldMessageClass}
                >
                  La fecha final no puede ser anterior a la inicial.
                </p>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
