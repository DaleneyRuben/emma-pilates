import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { ApiError } from "./problem";
import { createAdminQueryClient } from "./query-client";
import { useRequest } from "./use-request";

const setup = () => {
  const report = jest.fn();
  const client = createAdminQueryClient({
    sessionExpiry: { report, reset: jest.fn(), silence: jest.fn() },
    reportFailure: jest.fn(),
  });
  const { result } = renderHook(() => useRequest(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  return { report, request: result.current };
};

describe("useRequest", () => {
  it("gives the answer back", async () => {
    const { report, request } = setup();
    await expect(request(() => Promise.resolve("listo"))).resolves.toBe(
      "listo",
    );
    expect(report).not.toHaveBeenCalled();
  });

  it("fails at once without a connection, and sends nothing later", async () => {
    const { request } = setup();
    onlineManager.setOnline(false);
    try {
      const send = jest.fn(() => Promise.reject(new Error("offline")));
      await expect(request(send)).rejects.toThrow("offline");
      onlineManager.setOnline(true);
      expect(send).toHaveBeenCalledTimes(1);
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it("tells the session guard about a failure and still throws it", async () => {
    const { report, request } = setup();
    const ended = new ApiError({
      status: 401,
      code: "authentication_required",
    } as never);
    await expect(request(() => Promise.reject(ended))).rejects.toBe(ended);
    expect(report).toHaveBeenCalledWith(ended, undefined);
  });
});
