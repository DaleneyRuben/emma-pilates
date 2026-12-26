import { useRef } from "react";

type FocusHandlers = {
  onOpenAutoFocus?: (event: Event) => void;
  onCloseAutoFocus?: (event: Event) => void;
};

/** A menu's item is gone when the window closes: its button stays. */
const lasting = (active: HTMLElement): HTMLElement => {
  const label = active
    .closest('[role="menu"]')
    ?.getAttribute("aria-labelledby");
  return (label && document.getElementById(label)) || active;
};

/**
 * A window opened from the page's state has no Radix trigger, and Radix then
 * leaves the focus on the page. This gives it back to what had it when the
 * window opened (6-11), while that is still on the page.
 */
export function useFocusReturn({
  onOpenAutoFocus,
  onCloseAutoFocus,
}: FocusHandlers): Required<FocusHandlers> {
  const opener = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: (event) => {
      const active = document.activeElement;
      opener.current =
        active instanceof HTMLElement && active !== document.body
          ? lasting(active)
          : null;
      onOpenAutoFocus?.(event);
    },
    onCloseAutoFocus: (event) => {
      onCloseAutoFocus?.(event);
      if (event.defaultPrevented || opener.current?.isConnected !== true) {
        return;
      }
      event.preventDefault();
      opener.current.focus();
    },
  };
}
