import { normalizeProblem } from "./problem";

/** The server did not give what a read asked for; carries its status and RFC 9457 code. */
export class ApiReadError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(status: number, code: string) {
    super(`The read was answered with ${status}`);
    this.name = "ApiReadError";
    this.status = status;
    this.code = code;
  }
}

// These say nothing about the data asked for. A 404 or a 409 does: «there is
// none» is an answer the screens word themselves.
const saysNothing = (status: number) =>
  status === 401 || status === 403 || status === 429 || status >= 500;

/**
 * Audit 1.7.0, common cause A. The generated client resolves whatever the
 * status, so React Query took a 500 for a good answer: it replaced the data
 * already loaded and the screen read it as «there is nothing». A read
 * (GET) answered that way now throws, which fails the query and keeps its
 * data. A write still hands every answer to its caller.
 */
export function failUnansweredReads(fetcher: typeof globalThis.fetch): typeof globalThis.fetch {
  return async (input, init) => {
    const response = await fetcher(input, init);
    const read = (init?.method ?? "GET").toUpperCase() === "GET";
    if (!read || !saysNothing(response.status)) return response;
    const problem = normalizeProblem(await response.json().catch(() => null));
    throw new ApiReadError(response.status, problem.code);
  };
}
