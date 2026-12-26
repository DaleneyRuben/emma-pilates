import { reportUnauthorizedAnswers } from "./session-watch";

describe("reportUnauthorizedAnswers", () => {
  it.each([
    [401, 1],
    [403, 0],
    [200, 0],
  ])("hands back a %i and reports it %i times", async (status, times) => {
    const answer = new Response(null, { status });
    const report = jest.fn();
    const fetcher = reportUnauthorizedAnswers(jest.fn().mockResolvedValue(answer), report);

    await expect(fetcher("/api/v1/bookings")).resolves.toBe(answer);
    expect(report).toHaveBeenCalledTimes(times);
  });
});
