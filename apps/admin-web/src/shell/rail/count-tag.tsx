import { countFormat } from "../../components/table/pagination";
import { cn } from "../../lib/cn";

/** What waits on a page of the menu; its link reads it out in words. */
export function CountTag({
  value,
  onCurrent = false,
}: {
  value: number;
  /** On the solid row of the current page. */
  onCurrent?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1.5 tipo-pastilla tabular",
        onCurrent
          ? "bg-superficie text-texto"
          : "bg-primario text-sobre-primario",
      )}
    >
      {countFormat.format(value)}
    </span>
  );
}
