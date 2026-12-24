/** A query of the generated client: a refusal or a server error is data with its status. */
export type ReadQuery = { data?: { status: number }; isError: boolean };

/**
 * A request that ended with no usable answer: it threw, or the server said
 * anything but 200. What it would have told is unknown, never none or zero.
 * One that fails over an answer already loaded keeps what the screen shows.
 */
export const readFailed = (query: ReadQuery): boolean =>
  query.data?.status !== 200 && (query.isError || query.data !== undefined);
