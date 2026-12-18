import { AppState } from "react-native";
import { useEffect, useState } from "react";

/**
 * Follow-up 340: true once `open` has held for `settleMs` with the app active
 * all along. iOS makes the app inactive while it asks «Save Password?», so a
 * sheet that waits on this never opens over that question.
 */
export function useSettledActive(open: boolean, settleMs: number): boolean {
  const [settled, setSettled] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setSettled(false);
  }

  useEffect(() => {
    if (!open) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setSettled(true), settleMs);
    };
    if (AppState.currentState !== "inactive" && AppState.currentState !== "background") wait();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        wait();
      } else {
        clearTimeout(timer);
      }
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [open, settleMs]);

  return open && settled;
}
