import { useEffect, useState } from "react";
import { AppState } from "react-native";

import { boliviaCivilDate } from "./session-format";

/**
 * Bolivia's civil date today. The phone keeps an app open for days in the
 * background, and what its queries bring back may be the same as before, which
 * renders nothing: coming back on another day renders the screen again.
 */
export function useBoliviaDay(): string {
  const [, setSeenDay] = useState(() => boliviaCivilDate(new Date()));
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setSeenDay(boliviaCivilDate(new Date()));
    });
    return () => subscription.remove();
  }, []);
  return boliviaCivilDate(new Date());
}

/**
 * The chosen day of a screen that opens on today. A new day moves it along
 * when it stood on the day before, or on one already over; a later day the
 * person picked stays.
 */
export function useChosenDay(today: string): [string, (day: string) => void] {
  const [chosenDay, setChosenDay] = useState(today);
  const [seenDay, setSeenDay] = useState(today);
  if (seenDay !== today) {
    setSeenDay(today);
    if (chosenDay === seenDay || chosenDay < today) setChosenDay(today);
  }
  return [chosenDay, setChosenDay];
}
