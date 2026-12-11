import {
  isWriteConflict,
  retrySerializable,
} from '../../database/retry-serializable';

type RaceOptions = Parameters<typeof retrySerializable>[1];

// OBS20: Bookings racing into one Session conflict at COMMIT; the losers
// retry, and one that keeps losing answers as a full Session (409), never 500.
export const raceForPlace = async <Result>(
  execute: () => Promise<Result>,
  options?: RaceOptions,
): Promise<Result> => {
  try {
    return await retrySerializable(execute, options);
  } catch (error) {
    if (isWriteConflict(error)) {
      throw new Error('Session is full', { cause: error });
    }
    throw error;
  }
};
