import { ApiReadError } from "@pilates/mobile-core";

/** A query of the generated client: a refusal or a server error is data with its status. */
export type ReadQuery = { data?: { status: number }; error?: unknown; isError: boolean };

/**
 * A request that ended with no usable answer: it threw, or the server said
 * anything but 200. What it would have told is unknown, never none or zero.
 * Over an answer already saved it follows `useLoadFailed` (owner, 2026-12-22):
 * with no connection the saved one stays, a server that answers badly fails.
 */
export const readFailed = (query: ReadQuery): boolean =>
  query.data?.status === 200
    ? query.error instanceof ApiReadError
    : query.isError || query.data !== undefined;
