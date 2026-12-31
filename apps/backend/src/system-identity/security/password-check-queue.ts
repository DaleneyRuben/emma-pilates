import { RetryLaterException } from '../../http/retry-later.exception';

/** The password waited its whole turn without being checked or hashed. */
export class PasswordChecksBusyError extends RetryLaterException {
  constructor(retryAfterSeconds: number) {
    super(retryAfterSeconds, {
      code: 'password_checks_busy',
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
  // The first line is the next to be served; none of them is ever empty.
  let lines: { lane: Lane; waiting: (() => void)[] }[] = [];
  let running = 0;

  const startNext = (): void => {
    if (running >= slots) return;
    const line = lines.shift();
    const start = line?.waiting.shift();
    if (line === undefined || start === undefined) return;
    if (line.waiting.length > 0) lines.push(line);
    running += 1;
    start();
  };

  const join = (lane: Lane, start: () => void): void => {
    const line = lines.find((entry) => entry.lane === lane);
    if (line === undefined) lines.push({ lane, waiting: [start] });
    else line.waiting.push(start);
  };

  const leave = (start: () => void): void => {
    lines = lines
      .map(({ lane, waiting }) => ({
        lane,
        waiting: waiting.filter((entry) => entry !== start),
      }))
      .filter(({ waiting }) => waiting.length > 0);
  };

  const turn = (lane: Lane): Promise<void> =>
    new Promise((resolve, reject) => {
      let deadline: NodeJS.Timeout | undefined;
      const start = (): void => {
        clearTimeout(deadline);
        resolve();
      };
      join(lane, start);
      // Nobody is looking at a screen when a job or a script hashes.
      if (lane !== null) {
        deadline = setTimeout(() => {
          leave(start);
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
