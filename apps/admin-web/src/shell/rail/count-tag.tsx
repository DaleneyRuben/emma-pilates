import { countFormat } from "../../components/table/pagination";
import { cn } from "../../lib/cn";

/** What waits on a page of the menu; its link reads it out in words. */
export function CountTag({
  value,
  onCurrent = false,
  squared = false,
}: {
  value: number;
  /** On the solid row of the current page. */
  onCurrent?: boolean;
  /** The phone's «Más»: a tag like the ones of the lists. */
  squared?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex items-center justify-center tipo-pastilla tabular",
        squared
          ? "h-6 rounded-[8px] px-2"
          : "h-[22px] min-w-[22px] rounded-full px-1.5",
        onCurrent
          ? "bg-superficie text-texto"
          : "bg-primario text-sobre-primario",
      )}
    >
      {countFormat.format(value)}
    </span>
  );
}
