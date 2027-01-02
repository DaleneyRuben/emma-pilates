import { useLayoutEffect } from "react";
import { showWhole, useFadedSides } from "./sliding-row";

/**
 * A row of tabs that slides where its words have no room, faded on the side
 * that has more: it moves itself, never the page, until the chosen one is
 * whole. `content` is what the tabs say.
 */
export function useChosenInView(value: string, content: string) {
  const { ref, fadeClass, measure } = useFadedSides<HTMLDivElement>(content);
  useLayoutEffect(() => {
    showWhole(ref.current, "[aria-selected=true]");
  }, [ref, value]);
  return { ref, fadeClass, onScroll: measure };
}
