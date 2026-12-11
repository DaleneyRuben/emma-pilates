import { formatCancellationWindow, useStudioRules } from "@pilates/mobile-core";

/**
 * BG-1: booking, cancelling and moving an Evaluation close at the studio's
 * Cancellation Window, as a class does, so every line about it reads «2 h 30»
 * from the Studio Rules instead of a fixed «3 horas». Unknown (null) while
 * the rules load or when they fail: the line is left out rather than guessed.
 */
export function evaluationWindow(minutes: number | undefined): string | null {
  return minutes === undefined ? null : formatCancellationWindow(minutes);
}

export function useEvaluationWindow(fetcher: typeof globalThis.fetch): string | null {
  return evaluationWindow(useStudioRules(fetcher)?.cancellationWindowMinutes);
}
