/**
 * Stops the clock the pages read at `instant` and leaves every timer
 * running, so requests and typing still settle. The spec ends it with
 * `jest.useRealTimers()`.
 */
export const stopClockAt = (instant: string) =>
  jest.useFakeTimers({
    now: new Date(instant),
    doNotFake: [
      "hrtime",
      "nextTick",
      "performance",
      "queueMicrotask",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "requestIdleCallback",
      "cancelIdleCallback",
      "setImmediate",
      "clearImmediate",
      "setInterval",
      "clearInterval",
      "setTimeout",
      "clearTimeout",
    ],
  });
