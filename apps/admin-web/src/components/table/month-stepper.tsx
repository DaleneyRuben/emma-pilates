import { ChevronLeft, ChevronRight } from "../ui/icons";
import { addMonths, formatMonth } from "../../lib/bolivia-time";
import { cn } from "../../lib/cn";
import { Button } from "../ui/button";

/**
 * A month picker drawn as arrows around the month's name ("septiembre de
 * 2026"): browsers disagree on native month inputs, and a later month than
 * `latest` has nothing to show yet.
 */
export function MonthStepper({
  month,
  latest,
  inline = false,
  onChange,
}: {
  month: string;
  latest: string;
  /** Its own width on the phone too, beside other filters. */
  inline?: boolean;
  onChange: (month: string) => void;
}) {
  return (
    <div className={cn("flex items-center gap-2", !inline && "max-md:w-full")}>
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
        className={cn(
          "text-center tipo-titulo-seccion text-texto",
          !inline && "max-md:flex-1",
        )}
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
