import { useEffect, useState } from "react";
import { AppState } from "react-native";

// A wait reads as m:ss, as 01, 20, S01, and S06 draw it, and as h:mm:ss from an hour on.
export function formatCountdown(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds));
  const two = (value: number) => String(value).padStart(2, "0");
  const minutes = Math.floor(whole / 60);
  return minutes < 60
    ? `${minutes}:${two(whole % 60)}`
    : `${Math.floor(minutes / 60)}:${two(minutes % 60)}:${two(whole % 60)}`;
}

/**
 * Counts a wait down to zero, one second at a time. The clock
 * says how much is left: the system holds the app's timers while she is in
 * another one, and that time counts too.
 */
export function useCountdown(): [number, (seconds: number) => void] {
  const [remaining, setRemaining] = useState(0);
  const [until, setUntil] = useState(0);
  const waiting = remaining > 0;

  useEffect(() => {
    if (!waiting) return undefined;
    const read = () => setRemaining(Math.max(0, Math.ceil((until - Date.now()) / 1_000)));
    const timer = setInterval(read, 1_000);
    const foreground = AppState.addEventListener("change", (state) => {
      if (state === "active") read();
    });

    return () => {
      clearInterval(timer);
      foreground.remove();
    };
  }, [until, waiting]);

  return [
    remaining,
    (seconds) => {
      const whole = Math.max(0, Math.floor(seconds));
      setUntil(Date.now() + whole * 1_000);
      setRemaining(whole);
    },
  ];
}
