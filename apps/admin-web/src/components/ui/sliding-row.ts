import { useLayoutEffect, useRef, useState } from "react";

/** The faded end of a row that slides. */
const fade = 48;

const fades = {
  none: undefined,
  after:
    "[mask-image:linear-gradient(to_right,black_calc(100%-48px),transparent)]",
  before:
    "[mask-image:linear-gradient(to_left,black_calc(100%-48px),transparent)]",
  both: "[mask-image:linear-gradient(to_right,transparent,black_48px,black_calc(100%-48px),transparent)]",
} as const;

/**
 * A row that slides where it has no room fades on each side that has more.
 * `content` is what it says; `measure` goes on its scroll.
 */
export function useFadedSides<Row extends HTMLElement>(content: string) {
  const ref = useRef<Row>(null);
  const [side, setSide] = useState<keyof typeof fades>("none");
  const measure = () => {
    const row = ref.current;
    if (row === null) return;
    const before = row.scrollLeft > 1;
    const after = row.scrollWidth - row.clientWidth - row.scrollLeft > 1;
    setSide(
      before && after ? "both" : after ? "after" : before ? "before" : "none",
    );
  };
  useLayoutEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    // Larger letters or a panel that opens change it without a resize.
    const sizes =
      typeof ResizeObserver === "undefined"
        ? undefined
        : new ResizeObserver(measure);
    const row = ref.current;
    if (row !== null) {
      for (const part of [row, ...row.children]) sizes?.observe(part);
    }
    return () => {
      window.removeEventListener("resize", measure);
      sizes?.disconnect();
    };
  }, [content]);
  return { ref, fadeClass: fades[side], measure };
}

/** Slides the row, never the page, until the chosen part is whole. */
export const showWhole = (row: HTMLElement | null, chosen: string) => {
  const part = row?.querySelector<HTMLElement>(chosen);
  if (row === null || part == null) return;
  const seen = row.getBoundingClientRect();
  const place = part.getBoundingClientRect();
  if (place.right > seen.right - fade) {
    row.scrollLeft += place.right - seen.right + fade;
  } else if (place.left < seen.left + fade) {
    row.scrollLeft += place.left - seen.left - fade;
  }
};
