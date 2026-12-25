import { useRouter, type AnyRouter } from "@tanstack/react-router";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "../../lib/cn";
import { chipClass, selectedClass } from "./chip";

export type FilterChipOption<Value extends string> = {
  readonly value: Value | undefined;
  readonly label: string;
  /** Shown after a dot («Sin leer · 19») when known. */
  readonly count?: number;
};

/** Which sides of a row that slides have more to see. */
const useHiddenSides = (content: string) => {
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState({ before: false, after: false });
  const measure = () => {
    const row = ref.current;
    if (row === null) return;
    const before = row.scrollLeft > 1;
    const after = row.scrollWidth - row.clientWidth - row.scrollLeft > 1;
    setHidden((last) =>
      last.before === before && last.after === after ? last : { before, after },
    );
  };
  useLayoutEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [content]);
  return { ref, hidden, measure };
};

/** The faded end of a row that slides. */
const fade = 48;

/** Slides the row, never the page, until the chosen chip is whole. */
const showChosen = (row: HTMLElement | null) => {
  const chip = row?.querySelector<HTMLElement>("[aria-pressed=true]");
  if (row === null || chip == null) return;
  const seen = row.getBoundingClientRect();
  const place = chip.getBoundingClientRect();
  if (place.right > seen.right - fade) {
    row.scrollLeft += place.right - seen.right + fade;
  } else if (place.left < seen.left + fade) {
    row.scrollLeft += place.left - seen.left - fade;
  }
};

/** Whether the row shows the chosen chip from end to end. */
const showsChosen = (row: HTMLElement) => {
  const chip = row.querySelector<HTMLElement>("[aria-pressed=true]");
  if (chip === null) return true;
  const seen = row.getBoundingClientRect();
  const place = chip.getBoundingClientRect();
  return place.left >= seen.left - 1 && place.right <= seen.right + 1;
};

const fades = {
  after:
    "[mask-image:linear-gradient(to_right,black_calc(100%-48px),transparent)]",
  before:
    "[mask-image:linear-gradient(to_left,black_calc(100%-48px),transparent)]",
  both: "[mask-image:linear-gradient(to_right,transparent,black_48px,black_calc(100%-48px),transparent)]",
} as const;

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
  const { ref, hidden, measure } = useHiddenSides(content);
  const router = useRouter({ warn: false }) as AnyRouter | null;
  const chosenInView = useRef(true);
  useLayoutEffect(() => {
    showChosen(ref.current);
    chosenInView.current = true;
    // Choosing changes the address, and the router then puts every row that
    // slides back where it was.
    return router?.subscribe("onRendered", () => showChosen(ref.current));
  }, [ref, value, router]);
  // A count that arrives later widens the chips before the chosen one. A row
  // slid away from it by hand stays where it is.
  useLayoutEffect(() => {
    if (chosenInView.current) showChosen(ref.current);
  }, [ref, content]);
  const side =
    hidden.before && hidden.after
      ? "both"
      : hidden.after
        ? "after"
        : hidden.before
          ? "before"
          : null;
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
        side !== null && fades[side],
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
