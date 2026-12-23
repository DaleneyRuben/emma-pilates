// What fetch says when it cannot reach a server. On a phone it is Expo's, a
// plain Error that starts with «fetch failed: »; React Native, browsers and
// Node throw a TypeError.
const networkFailure = /network request failed|failed to fetch|fetch failed|load failed/i;
const expoFetchFailure = /^fetch failed: /;
// Expo says the same of a request the app cancelled and of a redirect, which is an answer.
const notTheNetwork = /cancell?ed|operation was aborted|redirect is not allowed/i;

/** True when a request got no answer from the server; any answer, even an error, is not that. */
export const failedToConnect = (error: unknown): boolean => {
  if (!(error instanceof Error) || notTheNetwork.test(error.message)) return false;
  return error instanceof TypeError
    ? networkFailure.test(error.message)
    : expoFetchFailure.test(error.message);
};
