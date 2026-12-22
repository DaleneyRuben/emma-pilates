import { useEffect, useRef } from "react";

/** Closing the detail column gives the focus back to the row it came from. */
export function useColumnFocus(openId: string | undefined) {
  const lastOpened = useRef<string | null>(null);
  useEffect(() => {
    if (openId !== undefined) {
      lastOpened.current = openId;
    } else if (lastOpened.current !== null) {
      const id = lastOpened.current;
      lastOpened.current = null;
      [...document.querySelectorAll<HTMLElement>("[data-row-id]")]
        .find((row) => row.dataset.rowId === id)
        ?.querySelector("button")
        ?.focus();
    }
  }, [openId]);
}
