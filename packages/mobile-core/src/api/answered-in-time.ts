/** How long a call a person waits for may take before it counts as failed. */
export const answerTimeoutMs = 15_000;

/** Runs a request that stops waiting after `answerTimeoutMs`, so no button spins for ever. */
export async function answeredInTime<Answer>(
  request: (init: { signal: AbortSignal }) => Promise<Answer>,
): Promise<Answer> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), answerTimeoutMs);
  try {
    return await request({ signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}
