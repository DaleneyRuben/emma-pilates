import { useCallback, useSyncExternalStore } from "react";

// Below the md step (index.css) the sidebar collapses into a drawer and popovers
// become bottom sheets (design system → Admin Desktop Web Responsiveness).
// From 700 px those sheets are centred windows, which the styles alone decide.
// A tablet held upright gets them at any width (W16): the largest iPads are
// 1024 px and more. A computer's narrow or upright window goes by its width.
export const narrowViewportQuery =
  "(max-width: 1023.98px), (pointer: coarse) and (orientation: portrait)";

/** A phone narrower than 375 px: what sits beside a text goes under it. */
export const smallPhoneQuery = "(max-width: 374.98px)";

const canMatch = (): boolean => typeof window.matchMedia === "function";

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!canMatch()) return () => undefined;
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => (canMatch() ? window.matchMedia(query).matches : false),
    () => false,
  );
}

export const useIsNarrowViewport = (): boolean =>
  useMediaQuery(narrowViewportQuery);
