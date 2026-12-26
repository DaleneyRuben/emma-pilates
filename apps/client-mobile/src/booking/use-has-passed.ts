import { useEffect, useState } from "react";

// A timer longer than this fires at once (32-bit milliseconds).
const longestTimer = 2 ** 31 - 1;

/**
 * Whether an instant (epoch milliseconds) is already past, turning true by
 * itself when it comes with the screen open. An unknown instant has not passed.
 */
export function useHasPassed(instant: number | undefined): boolean {
  const [now, setNow] = useState(() => Date.now());
  const passed = instant !== undefined && instant <= now;

  useEffect(() => {
    if (instant === undefined || passed) return undefined;
    const left = Math.max(0, instant - Date.now());
    const timer = setTimeout(() => setNow(Date.now()), Math.min(left, longestTimer));
    return () => clearTimeout(timer);
  }, [instant, now, passed]);

  return passed;
}
