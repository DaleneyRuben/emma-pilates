import {
  getGetCurrentClientSubscriptionQueryKey,
  useGetCurrentClientSubscription,
} from "@pilates/api-contracts";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, waitFor } from "@testing-library/react-native";

import { createMobileQueryClient } from "../query/client";
import { Text } from "../ui/text";
import { ApiReadError, failUnansweredReads } from "./read-failures";

const answer = (status: number, body: unknown = {}) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status });

describe("failUnansweredReads", () => {
  it.each([401, 403, 429, 500, 502, 503])(
    "throws a read the server answered with %i",
    async (status) => {
      const fetcher = failUnansweredReads(async () =>
        answer(status, { code: "some_code", status }),
      );

      await expect(fetcher("/api/v1/bookings", { method: "GET" })).rejects.toMatchObject({
        code: "some_code",
        name: "ApiReadError",
        status,
      });
      await expect(fetcher("/api/v1/bookings")).rejects.toBeInstanceOf(ApiReadError);
    },
  );

  it("throws too when the failure is a proxy page and not JSON", async () => {
    const fetcher = failUnansweredReads(async () => new Response("<html>", { status: 502 }));

    await expect(fetcher("/api/v1/bookings")).rejects.toMatchObject({
      code: "unexpected_error",
      status: 502,
    });
  });

  it.each([200, 204, 400, 404, 409, 422])("hands over a read answered with %i", async (status) => {
    const response = answer(status);
    const fetcher = failUnansweredReads(async () => response);

    await expect(fetcher("/api/v1/bookings", { method: "GET" })).resolves.toBe(response);
  });

  it.each(["POST", "PUT", "PATCH", "DELETE"])(
    "hands every answer of a %s to its caller, which words the refusal",
    async (method) => {
      const response = answer(403, { code: "client_access_required" });
      const fetcher = failUnansweredReads(async () => response);

      await expect(fetcher("/api/v1/bookings", { method })).resolves.toBe(response);
    },
  );
});

describe("a generated read through it", () => {
  function Probe({ fetcher }: { fetcher: typeof globalThis.fetch }) {
    const view = useGetCurrentClientSubscription({ fetcher });
    const status = (view.data?.data as { status?: string } | undefined)?.status ?? "nothing";
    return <Text variant="cuerpo">{`${status} ${view.isError ? "failed" : "fine"}`}</Text>;
  }

  it("fails the query, and keeps what was already loaded when a refresh fails", async () => {
    let next = answer(500);
    const fetcher = failUnansweredReads(async () => next);
    const client = createMobileQueryClient();
    const screen = await render(
      <QueryClientProvider client={client}>
        <Probe fetcher={fetcher} />
      </QueryClientProvider>,
    );
    const refresh = () =>
      act(async () => {
        await client.refetchQueries({ queryKey: getGetCurrentClientSubscriptionQueryKey() });
      });

    await waitFor(() => expect(screen.getByText("nothing failed")).toBeOnTheScreen());

    next = answer(200, { status: "active" });
    await refresh();
    await waitFor(() => expect(screen.getByText("active fine")).toBeOnTheScreen());

    next = answer(503);
    await refresh();
    await waitFor(() => expect(screen.getByText("active failed")).toBeOnTheScreen());
    client.clear();
  });
});
