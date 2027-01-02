import { useSyncExternalStore } from "react";

const usualLetter = 16;

const letterScale = (): number => {
  const size = Number.parseFloat(
    getComputedStyle(document.documentElement).fontSize,
  );
  return Math.max(1, (size || usualLetter) / usualLetter);
};

/** One rem tall: it changes size exactly when the letter does. */
function subscribe(onChange: () => void) {
  if (typeof ResizeObserver !== "function") return () => undefined;
  const probe = document.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText =
    "position:fixed;visibility:hidden;pointer-events:none;width:1rem;height:1rem";
  document.body.append(probe);
  const observer = new ResizeObserver(onChange);
  observer.observe(probe);
  return () => {
    observer.disconnect();
    probe.remove();
  };
}

/** Over 1 with a larger letter in the browser, also if it changes here. */
export const useLetterScale = (): number =>
  useSyncExternalStore(subscribe, letterScale, () => 1);
