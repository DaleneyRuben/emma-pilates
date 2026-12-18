import {
  isWriteConflict,
  retrySerializable,
} from '../../database/retry-serializable';

type RaceOptions = Parameters<typeof retrySerializable>[1];

// Every racer for one Session reads its Bookings, so each round commits only
// one of them (2026-12-18: six racers lost 5, 4, 3, 2 and 1 rounds), and a
// Client may lose a round to every Client ahead of her. The shared five
// attempts told the sixth of six racers that a Session with eight places was
// full; twenty cover a class opening to a full room, with the capped backoff
// keeping the slowest racer within a few seconds.
const raceAttempts = 20;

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
      maxAttempts: raceAttempts,
      ...options,
    });
  } catch (error) {
    if (isWriteConflict(error)) {
      throw new Error('Session is full', { cause: error });
    }
    throw error;
  }
};
