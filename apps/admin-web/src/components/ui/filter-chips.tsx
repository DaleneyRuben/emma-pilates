import { useRouter, type AnyRouter } from "@tanstack/react-router";
import { useLayoutEffect, useRef } from "react";
import { cn } from "../../lib/cn";
import { chipClass, selectedClass } from "./chip";
import { showWhole, useFadedSides } from "./sliding-row";

export type FilterChipOption<Value extends string> = {
  readonly value: Value | undefined;
  readonly label: string;
  /** Shown after a dot («Nuevos · 19») when known. */
  readonly count?: number;
};

const chosenChip = "[aria-pressed=true]";

/** Whether the row shows the chosen chip from end to end. */
const showsChosen = (row: HTMLElement) => {
  const chip = row.querySelector<HTMLElement>(chosenChip);
  if (chip === null) return true;
  const seen = row.getBoundingClientRect();
  const place = chip.getBoundingClientRect();
  return place.left >= seen.left - 1 && place.right <= seen.right + 1;
};

/**
 * FIX-091: a list's filter as a row of chips, one chosen at a time (the
 * catch-all chip carries `undefined`).
 */
export function FilterChips<Value extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: Value | undefined;
  options: readonly FilterChipOption<Value>[];
  onChange: (value: Value | undefined) => void;
  className?: string;
}) {
  const texts = options.map((option) =>
    option.count === undefined
      ? option.label
      : `${option.label} · ${option.count}`,
  );
  const content = texts.join();
  const { ref, fadeClass, measure } = useFadedSides<HTMLDivElement>(content);
  const router = useRouter({ warn: false }) as AnyRouter | null;
  const chosenInView = useRef(true);
  useLayoutEffect(() => {
    showWhole(ref.current, chosenChip);
    chosenInView.current = true;
    // Choosing changes the address, and the router then puts every row that
    // slides back where it was.
    return router?.subscribe("onRendered", () =>
      showWhole(ref.current, chosenChip),
    );
  }, [ref, value, router]);
  // A count that arrives later widens the chips before the chosen one. A row
  // slid away from it by hand stays where it is.
  useLayoutEffect(() => {
    if (chosenInView.current) showWhole(ref.current, chosenChip);
  }, [ref, content]);
  return (
    <div
      ref={ref}
      role="group"
      aria-label={label}
      onScroll={(event) => {
        chosenInView.current = showsChosen(event.currentTarget);
        measure();
      }}
      className={cn(
        // On the phone the filters are one row that slides past the edge, and
        // fades on the side that has more.
        "flex gap-1.5 max-md:-mx-4 max-md:-my-1 max-md:scroll-px-12 max-md:overflow-x-auto max-md:px-4 max-md:py-1 max-md:[scrollbar-width:none] md:flex-wrap",
        fadeClass,
        className,
      )}
    >
      {options.map((option, index) => {
        const chosen = option.value === value;
        return (
          <button
            key={option.label}
            type="button"
            aria-pressed={chosen}
            onClick={() => onChange(option.value)}
            className={cn(chipClass, chosen && selectedClass)}
          >
            {texts[index]}
          </button>
        );
      })}
    </div>
  );
}
