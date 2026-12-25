import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "../ui/icons";
import {
  addDays,
  formatShortWeekRange,
  formatWeekRange,
  weekStartOf,
} from "../../lib/bolivia-time";
import { useIsNarrowViewport } from "../../shell/use-media-query";
import { Button } from "../ui/button";
import { TextLink } from "../ui/text-link";

/** A round arrow with the rose line of the small buttons. */
const arrowClass = "rounded-full border border-borde-fuerte";

/**
 * The Bolivia week on screen (its Monday) between arrows, with "Hoy" back to
 * the current week and the week's dates beside them (AW02, AW25). On the
 * phone the short dates sit between the arrows, and "Hoy" under them only
 * while another week is open.
 */
export function WeekStepper({
  monday,
  today,
  onChange,
  aside,
}: {
  monday: string;
  today: string;
  onChange: (monday: string) => void;
  /** At the end of the row, on the laptop. */
  aside?: ReactNode;
}) {
  const phone = useIsNarrowViewport();
  const current = weekStartOf(today);
  const previous = (
    <Button
      variant="neutral"
      size="icon"
      aria-label="Semana anterior"
      className={arrowClass}
      onClick={() => onChange(addDays(monday, -7))}
    >
      <ChevronLeft size={18} aria-hidden="true" />
    </Button>
  );
  const next = (
    <Button
      variant="neutral"
      size="icon"
      aria-label="Semana siguiente"
      className={arrowClass}
      onClick={() => onChange(addDays(monday, 7))}
    >
      <ChevronRight size={18} aria-hidden="true" />
    </Button>
  );

  if (phone) {
    return (
      <div className="flex w-full items-center gap-2">
        {previous}
        <div className="flex flex-1 flex-col items-center text-texto">
          <p className="text-center tipo-titulo-seccion">
            {formatShortWeekRange(monday)}
          </p>
          {monday === current ? null : (
            <TextLink onClick={() => onChange(current)}>Hoy</TextLink>
          )}
        </div>
        {next}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Button variant="neutral" size="sm" onClick={() => onChange(current)}>
        Hoy
      </Button>
      {previous}
      {next}
      <p className="tipo-titulo-seccion text-texto">
        {formatWeekRange(monday)}
      </p>
      {aside}
    </div>
  );
}
