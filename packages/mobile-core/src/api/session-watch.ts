/**
 * Audit 5-07: a session can end elsewhere (another phone's password change, a
 * deactivated Account, its expiry) while the app is open. A 401 alone does not
 * prove it, so it is only reported: the session manager asks the server.
 */
export function reportUnauthorizedAnswers(
  fetcher: typeof globalThis.fetch,
  report: () => void,
): typeof globalThis.fetch {
  return async (input, init) => {
    const response = await fetcher(input, init);
    if (response.status === 401) report();
    return response;
  };
}
