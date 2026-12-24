import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, render, waitFor } from "@testing-library/react-native";
import {
  dehydrate,
  onlineManager,
  QueryClient,
  type QueryClient as QueryClientType,
  useIsRestoring,
  useQueryClient,
} from "@tanstack/react-query";

import { createMobilePersister, getPersistedCacheKey, persistedCacheVersion } from "./persistence";
import { clearMobileQueryCache, MobileQueryProvider } from "./provider";
import { Text } from "../ui/text";

let providedClient: QueryClientType | undefined;

function QueryClientProbe() {
  providedClient = useQueryClient();

  return <Text variant="cuerpo">query client available</Text>;
}

function RestoredBookingsProbe() {
  const client = useQueryClient();
  const restoring = useIsRestoring();
  providedClient = client;

  return (
    <Text variant="cuerpo">
      {restoring ? "restoring" : JSON.stringify(client.getQueryData(["/api/v1/bookings"]) ?? null)}
    </Text>
  );
}

describe("MobileQueryProvider", () => {
  afterEach(async () => {
    clearMobileQueryCache();
    onlineManager.setOnline(true);
    await AsyncStorage.clear();
  });

  it("provides the mobile QueryClient to app content", async () => {
    const screen = await render(
      <MobileQueryProvider>
        <QueryClientProbe />
      </MobileQueryProvider>,
    );

    expect(screen.getByText("query client available")).toBeOnTheScreen();
  });

  it("clears in-memory server state on logout", async () => {
    await render(
      <MobileQueryProvider>
        <QueryClientProbe />
      </MobileQueryProvider>,
    );
    providedClient?.setQueryData(["sessions"], [{ id: "session-1" }]);

    clearMobileQueryCache();

    expect(providedClient?.getQueryData(["sessions"])).toBeUndefined();
  });

  it("restores the signed-in Account's persisted read-only cache", async () => {
    const seeded = new QueryClient();
    seeded.setQueryData(["/api/v1/bookings"], [{ bookingId: "booking-1" }]);
    await createMobilePersister("account-1").persistClient({
      buster: persistedCacheVersion,
      clientState: dehydrate(seeded),
      timestamp: Date.now(),
    });

    const screen = await render(
      <MobileQueryProvider accountId="account-1">
        <RestoredBookingsProbe />
      </MobileQueryProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/booking-1/)).toBeOnTheScreen();
    });
  });

  // Cause A: the save is recent, the answer passed its day while the app was closed.
  it("does not restore an answer older than a day", async () => {
    const hour = 60 * 60 * 1_000;
    const seeded = new QueryClient();
    seeded.setQueryData(["/api/v1/bookings"], [{ bookingId: "booking-1" }], {
      updatedAt: Date.now() - 46 * hour,
    });
    await createMobilePersister("account-1").persistClient({
      buster: persistedCacheVersion,
      clientState: dehydrate(seeded),
      timestamp: Date.now() - 23 * hour,
    });

    const screen = await render(
      <MobileQueryProvider accountId="account-1">
        <RestoredBookingsProbe />
      </MobileQueryProvider>,
    );

    await act(() => new Promise((resolve) => setTimeout(resolve, 100)));
    expect(screen.queryByText(/booking-1/)).toBeNull();
  });

  it("persists only allowlisted queries under the Account key", async () => {
    await render(
      <MobileQueryProvider accountId="account-2">
        <RestoredBookingsProbe />
      </MobileQueryProvider>,
    );
    await waitFor(() => {
      expect(providedClient).toBeDefined();
    });

    await act(async () => {
      providedClient?.setQueryData(["/api/v1/bookings"], [{ bookingId: "booking-2" }]);
      providedClient?.setQueryData(["/api/v1/clients/current"], {
        data: { name: "Lucía Fernández" },
        status: 200,
      });
      providedClient?.setQueryData(["/api/v1/notifications", { limit: 50 }], {
        items: [{ id: "n-secret" }],
      });
    });

    await waitFor(
      async () => {
        const stored = await AsyncStorage.getItem(getPersistedCacheKey("account-2"));
        expect(stored).toContain("booking-2");
        expect(stored).toContain("Lucía Fernández");
        expect(stored).not.toContain("n-secret");
      },
      { timeout: 4_000 },
    );
  });

  // Audit 1.7.0, cause A: a 500 dropped the last good answer from the phone.
  it("keeps the last good answer saved after a later read fails", async () => {
    jest.useFakeTimers();
    await render(
      <MobileQueryProvider accountId="account-1">
        <QueryClientProbe />
      </MobileQueryProvider>,
    );
    providedClient?.setQueryData(["/api/v1/bookings"], { data: ["booking-1"], status: 200 });
    await act(async () => {
      await providedClient
        ?.fetchQuery({
          queryFn: () => Promise.reject(new Error("500")),
          queryKey: ["/api/v1/bookings"],
        })
        .catch(() => undefined);
      await jest.advanceTimersByTimeAsync(2_000);
    });
    jest.useRealTimers();

    const saved = JSON.parse(
      (await AsyncStorage.getItem(getPersistedCacheKey("account-1"))) ?? "{}",
    ) as { clientState: { queries: { state: Record<string, unknown> }[] } };
    expect(saved.clientState.queries).toHaveLength(1);
    expect(saved.clientState.queries[0]?.state).toMatchObject({
      data: { data: ["booking-1"], status: 200 },
      error: null,
      status: "success",
    });
  });

  it("shows an offline banner while the device has no connectivity", async () => {
    const screen = await render(
      <MobileQueryProvider>
        <QueryClientProbe />
      </MobileQueryProvider>,
    );

    await act(async () => {
      onlineManager.setOnline(false);
    });
    expect(screen.getByText("Sin conexión. Mostrando lo último guardado.")).toBeOnTheScreen();

    await act(async () => {
      onlineManager.setOnline(true);
    });
    expect(screen.queryByText("Sin conexión. Mostrando lo último guardado.")).not.toBeOnTheScreen();
  });
});
