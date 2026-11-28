/**
 * Resolves once React has had a frame to draw what was just set: a picked
 * photo shows before a re-encode keeps the JS thread busy for seconds on
 * Android (test session, #405).
 */
export const afterNextPaint = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 0));
  });
