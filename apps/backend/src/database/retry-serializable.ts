type RetryOptions = {
  sleep?: (milliseconds: number) => Promise<void>;
  /** Another failure that a fresh snapshot can clear, such as a unique code
   * claimed under a snapshot taken before a concurrent commit (BKM-017). */
  retryAlso?: (error: unknown) => boolean;
  /** Spreads each backoff so racing transactions do not retry in step. */
  random?: () => number;
  /** Every try, the first included. */
  maxAttempts?: number;
};

const defaultMaxAttempts = 5;
// The fifth attempt's base: a long race keeps retrying without waiting seconds.
const maxBackoffMilliseconds = 160;

type PrismaFailure = {
  code?: unknown;
  name?: unknown;
  cause?: { originalCode?: unknown };
  meta?: { driverAdapterError?: { cause?: { originalCode?: unknown } } };
};

// PostgreSQL's serialization failure and its deadlock: a fresh try clears both.
const isConflictCode = (code: unknown): boolean =>
  code === '40001' || code === '40P01';

// A raw query (such as a FOR UPDATE lock) reports either as P2010
// carrying the PostgreSQL code instead of P2034, and a conflict
// found at COMMIT arrives as the bare driver adapter error (OBS20).
export const isWriteConflict = (error: unknown): boolean => {
  if (typeof error !== 'object' || error === null) return false;
  const failure = error as PrismaFailure;

  return (
    failure.code === 'P2034' ||
    (failure.code === 'P2010' &&
      isConflictCode(failure.meta?.driverAdapterError?.cause?.originalCode)) ||
    (failure.name === 'DriverAdapterError' &&
      isConflictCode(failure.cause?.originalCode))
  );
};

const wait = (milliseconds: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

export const retrySerializable = async <Result>(
  execute: () => Promise<Result>,
  {
    sleep = wait,
    retryAlso = () => false,
    random = Math.random,
    maxAttempts = defaultMaxAttempts,
  }: RetryOptions = {},
): Promise<Result> => {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      return await execute();
    } catch (error) {
      const retryable = isWriteConflict(error) || retryAlso(error);
      if (!retryable || attempt === maxAttempts - 1) throw error;
      const backoff = Math.min(10 * 2 ** attempt, maxBackoffMilliseconds);
      await sleep(backoff + Math.floor(random() * backoff));
    }
  }

  throw new Error('Unreachable retry state');
};
