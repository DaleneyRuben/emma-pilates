import { useEffect, useRef } from "react";

/**
 * Closing the detail column gives the focus back to the row it came from, or
 * to what opened it (`opener`) when it was no row's.
 */
export function useColumnFocus(
  openId: string | undefined,
  opener?: Element | null,
) {
  const lastOpened = useRef<string | null>(null);
  useEffect(() => {
    if (openId !== undefined) {
      lastOpened.current = openId;
    } else if (lastOpened.current !== null) {
      const id = lastOpened.current;
      lastOpened.current = null;
      const button =
        [...document.querySelectorAll<HTMLElement>("[data-row-id]")]
          .find((row) => row.dataset.rowId === id)
          ?.querySelector("button") ?? opener;
      if (button instanceof HTMLElement) button.focus();
    }
  }, [openId, opener]);
}
