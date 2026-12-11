/** A fetcher answering every call with one response, for the API wrapper specs. */
export function answering(status: number, body?: unknown): jest.Mock & typeof globalThis.fetch {
  return jest.fn(() =>
    Promise.resolve(
      new Response(body === undefined ? null : JSON.stringify(body), {
        headers: { "Content-Type": "application/json" },
        status,
      }),
    ),
  ) as unknown as jest.Mock & typeof globalThis.fetch;
}

/** The path, method and parsed body of the fetcher's only call. */
export function onlyCall(fetcher: jest.Mock) {
  expect(fetcher).toHaveBeenCalledTimes(1);
  const [path, init] = fetcher.mock.calls[0] as [string, RequestInit | undefined];
  return {
    path,
    method: init?.method,
    body: typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : undefined,
  };
}
