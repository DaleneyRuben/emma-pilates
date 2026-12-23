import {
  isWriteConflict,
  retrySerializable,
} from '../../database/retry-serializable';

type RaceOptions = Omit<
  NonNullable<Parameters<typeof retrySerializable>[1]>,
  'maxAttempts'
>;

// Every racer for one Session reads its Bookings, so each round commits only
// one of them and a Client may lose a round to every Client racing with her:
// the bound must cover the Clients booking one Session at the same moment.
export const raceAttempts = 20;

// OBS20: Bookings racing into one Session conflict at COMMIT; the losers
// retry until the Session has no place left, which their own attempt then
// reports. One that still loses after raceAttempts answers as a full Session
// (409), never 500.
export const raceForPlace = async <Result>(
  execute: () => Promise<Result>,
  options?: RaceOptions,
): Promise<Result> => {
  try {
    return await retrySerializable(execute, {
      ...options,
      maxAttempts: raceAttempts,
    });
  } catch (error) {
    if (isWriteConflict(error)) {
      throw new Error('Session is full', { cause: error });
    }
    throw error;
  }
};
