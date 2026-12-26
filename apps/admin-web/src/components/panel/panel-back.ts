import { createContext, useContext, useLayoutEffect } from "react";

/** Takes the step back that closing the panel does first, or none (W12). */
export const PanelBackContext = createContext<
  ((step: (() => void) | null) => void) | null
>(null);

/**
 * While `active`, the panel's «×» (or Escape, or «Volver») takes this step
 * back and leaves the panel open.
 */
export function usePanelBack(active: boolean, back: () => void): void {
  const setStep = useContext(PanelBackContext);
  useLayoutEffect(() => {
    if (!active || setStep === null) return;
    setStep(back);
    return () => setStep(null);
  });
}
