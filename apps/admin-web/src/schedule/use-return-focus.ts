import { useEffect, useRef } from "react";

/** Closing the class beside the week gives the focus back to its block. */
export function useReturnFocus(openId: string | undefined) {
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (openId !== undefined) {
      last.current = openId;
      return;
    }
    const id = last.current;
    last.current = null;
    if (id === null) return;
    [...document.querySelectorAll<HTMLElement>("[data-session-id]")]
      .find((block) => block.dataset.sessionId === id)
      ?.focus();
  }, [openId]);
}
