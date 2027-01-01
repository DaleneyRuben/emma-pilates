import { ChevronLeft, ChevronRight } from "../ui/icons";
import { addMonths, formatMonth } from "../../lib/bolivia-time";
import { Button } from "../ui/button";

/**
 * A month picker drawn as arrows around the month's name ("septiembre de
 * 2026"): browsers disagree on native month inputs, and a later month than
 * `latest` has nothing to show yet. Always under the title, at the left, with
 * its arrows beside the name (owner, 1 Jan 2027).
 */
export function MonthStepper({
  month,
  latest,
  onChange,
}: {
  month: string;
  latest: string;
  onChange: (month: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="neutral"
        size="icon"
        className="rounded-full border border-borde-fuerte"
        aria-label="Mes anterior"
        onClick={() => onChange(addMonths(month, -1))}
      >
        <ChevronLeft size={18} aria-hidden="true" />
      </Button>
      <p
        aria-live="polite"
        className="text-center tipo-titulo-seccion text-texto"
      >
        {formatMonth(month)}
      </p>
      <Button
        variant="neutral"
        size="icon"
        className="rounded-full border border-borde-fuerte"
        aria-label="Mes siguiente"
        disabled={month >= latest}
        onClick={() => onChange(addMonths(month, 1))}
      >
        <ChevronRight size={18} aria-hidden="true" />
      </Button>
    </div>
  );
}
