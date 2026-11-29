import { AppState } from "react-native";

/**
 * Resolves once React has had a frame to draw what was just set: a picked
 * photo shows before a re-encode keeps the JS thread busy for seconds on
 * Android (test session, #405).
 */
export const afterNextPaint = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 0));
  });

/**
 * Calls `onReturned` once when the app comes back to the foreground after
 * leaving it, as the Android photo picker makes it do. Its promise resolves
 * only seconds later, once the photo is copied (test session, #405), so the
 * screen can say «Preparando foto…» at once. Returns the unsubscribe.
 */
export function listenForReturn(onReturned: (() => void) | undefined): () => void {
  if (onReturned === undefined) return () => undefined;
  let left = false;
  let called = false;
  const subscription = AppState.addEventListener("change", (state) => {
    if (state !== "active") {
      left = true;
      return;
    }
    if (left && !called) {
      called = true;
      onReturned();
    }
  });
  return () => subscription.remove();
}
