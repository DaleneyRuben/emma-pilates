import { useLayoutEffect, useRef } from "react";

/**
 * A row of tabs that slides where its words have no room: it moves itself,
 * never the page, until the chosen one is whole.
 */
export function useChosenInView(value: string) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const row = ref.current;
    const tab = row?.querySelector<HTMLElement>("[aria-selected=true]");
    if (row === null || tab == null) return;
    const seen = row.getBoundingClientRect();
    const place = tab.getBoundingClientRect();
    if (place.right > seen.right) {
      row.scrollLeft += place.right - seen.right + edge;
    } else if (place.left < seen.left) {
      row.scrollLeft += place.left - seen.left - edge;
    }
  }, [value]);
  return ref;
}

/** The row's own air at each end, and its line. */
const edge = 5;
