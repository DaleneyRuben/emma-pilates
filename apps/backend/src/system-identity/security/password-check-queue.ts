import { RetryLaterException } from '../../http/retry-later.exception';

/** The password waited its whole turn without being checked or hashed. */
export class PasswordChecksBusyError extends RetryLaterException {
  constructor(retryAfterSeconds: number) {
    super(retryAfterSeconds, {
      code: 'rate_limit_exceeded',
      detail: 'Too many password checks at once. Try again later',
    });
  }
}

/** Who is waiting: a network address, or null for work outside a request. */
type Lane = string | null;

const retryAfterSeconds = 5;

/**
 * Runs a few password checks at a time (ADR-0120). Waiting ones start by
 * address, one address after another, so whoever sends many only delays
 * themselves.
 */
export const createPasswordCheckQueue = ({
  slots,
  longestWaitMilliseconds,
}: {
  slots: number;
  longestWaitMilliseconds: number;
}) => {
  // A Map keeps insertion order, so its first lane is the next to be served.
  const lanes = new Map<Lane, Set<() => void>>();
  let running = 0;

  const startNext = (): void => {
    const next = lanes.entries().next();
    if (next.done === true || running >= slots) return;
    const [lane, waiting] = next.value;
    const [start] = waiting;
    waiting.delete(start);
    lanes.delete(lane);
    if (waiting.size > 0) lanes.set(lane, waiting);
    running += 1;
    start();
  };

  const leave = (lane: Lane, start: () => void): void => {
    const waiting = lanes.get(lane);
    waiting?.delete(start);
    if (waiting?.size === 0) lanes.delete(lane);
  };

  const turn = (lane: Lane): Promise<void> =>
    new Promise((resolve, reject) => {
      let deadline: NodeJS.Timeout | undefined;
      const start = (): void => {
        clearTimeout(deadline);
        resolve();
      };
      const waiting = lanes.get(lane) ?? new Set();
      lanes.set(lane, waiting.add(start));
      // Nobody is looking at a screen when a job or a script hashes.
      if (lane !== null) {
        deadline = setTimeout(() => {
          leave(lane, start);
          reject(new PasswordChecksBusyError(retryAfterSeconds));
        }, longestWaitMilliseconds);
      }
      startNext();
    });

  const run = async <T>(lane: Lane, check: () => Promise<T>): Promise<T> => {
    await turn(lane);
    try {
      return await check();
    } finally {
      running -= 1;
      startNext();
    }
  };

  return { run };
};
