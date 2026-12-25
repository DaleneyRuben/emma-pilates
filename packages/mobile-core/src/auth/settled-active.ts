import { AppState } from "react-native";
import { useEffect, useEffectEvent, useRef, useState } from "react";

/** A system question this soon after the sheet opened came for the sign-in, not for the sheet. */
const lateQuestionMs = 4_000;

/**
 * Follow-up 340: true once `open` has held for `settleMs` with the app active
 * all along. iOS makes the app inactive while it asks «Save Password?», so a
 * sheet that waits on this never opens over that question; when the question
 * comes just after the sheet, the sheet gives way and settles again. `held`
 * keeps it open while its own prompt (Face ID) makes the app inactive.
 */
export function useSettledActive(open: boolean, settleMs: number, held = false): boolean {
  const [settled, setSettled] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  const settledAt = useRef<number | null>(null);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setSettled(false);
  }

  const giveWay = useEffectEvent(() => {
    if (held || settledAt.current === null) return;
    if (Date.now() - settledAt.current < lateQuestionMs) {
      settledAt.current = null;
      setSettled(false);
    }
  });

  useEffect(() => {
    if (!open) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = () => {
      clearTimeout(timer);
      if (settledAt.current !== null) return;
      timer = setTimeout(() => {
        settledAt.current = Date.now();
        setSettled(true);
      }, settleMs);
    };
    if (AppState.currentState !== "inactive" && AppState.currentState !== "background") wait();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        wait();
      } else {
        clearTimeout(timer);
        giveWay();
      }
    });
    return () => {
      clearTimeout(timer);
      settledAt.current = null;
      subscription.remove();
    };
  }, [open, settleMs]);

  return open && settled;
}
