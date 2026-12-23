import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, createMemoryPushPlatform } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const notificationId = "11111111-1111-4111-8111-111111111111";
const subscriptionPush = {
  notificationId,
  type: "subscription_expiring",
  destinationType: "subscription",
  destinationId: "22222222-2222-4222-8222-222222222222",
};

function clientFetcher() {
  return routeFetcher({
    "/api/v1/clients/current": () =>
      jsonResponse({
        id: "client-1",
        name: "Lucía Fernández",
        email: "lucia@example.com",
        phone: null,
        referralCode: "REF-LUCIA",
      }),
    "/api/v1/clients/current/subscription": () =>
      jsonResponse({
        status: "active",
        subscription: {
          id: "subscription-1",
          planName: "Paquete de 8 clases",
          originalClassAllowance: 8,
          remainingClassAllowance: 5,
          startsOn: "2026-09-11",
          endsOn: "2026-10-11",
        },
      }),
    "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 3 }),
    [`POST /api/v1/notifications/${notificationId}/read`]: () =>
      new Response(null, { status: 204 }),
    "PUT /api/v1/notifications/devices/current": () => new Response(null, { status: 204 }),
  });
}

async function renderSignedIn(device = createMemoryPushPlatform()) {
  const fetcher = clientFetcher();
  const screen = await render(
    <App
      runtime={createClientRuntime(fetcher, {
        installationIdentifier: () => Promise.resolve("installation-1"),
        pushPlatform: device.platform,
      })}
    />,
  );
  // A launch push may open a pushed screen at once, which hides the tab bar.
  await waitFor(
    () =>
      expect(screen.getByTestId("tab-booking", { includeHiddenElements: true })).toBeOnTheScreen(),
    { timeout: 10_000 },
  );
  return { device, fetcher, screen };
}

describe("Client push notifications (NOT-002)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("registers this installation for the signed-in Client", async () => {
    const { fetcher } = await renderSignedIn();

    await waitFor(() =>
      expect(fetcher).toHaveBeenCalledWith(
        "/api/v1/notifications/devices/current",
        expect.objectContaining({ method: "PUT" }),
      ),
    );
  });

  it("opens a tapped push's destination and marks it read", async () => {
    const { device, fetcher, screen } = await renderSignedIn();

    await act(async () => device.tap(subscriptionPush));

    await waitFor(() => expect(screen.getByRole("header", { name: "Mi plan" })).toBeOnTheScreen());
    expect(fetcher).toHaveBeenCalledWith(
      `/api/v1/notifications/${notificationId}/read`,
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("opens the push that launched the app once navigation is ready", async () => {
    const { screen } = await renderSignedIn(
      createMemoryPushPlatform("granted", { launchTap: subscriptionPush }),
    );

    await waitFor(() => expect(screen.getByRole("header", { name: "Mi plan" })).toBeOnTheScreen());
  });

  // Booking ADR-0022: the same notice, for who can book and who cannot yet.
  describe.each(["tapped", "launched the app"])("the announcement of booking that %s", (how) => {
    const open = async (destinationType: string) => {
      const push = {
        ...subscriptionPush,
        type: "booking_opened",
        destinationType,
        destinationId: null,
      };
      if (how !== "tapped") {
        return renderSignedIn(createMemoryPushPlatform("granted", { launchTap: push }));
      }
      const signedIn = await renderSignedIn();
      await act(async () => signedIn.device.tap(push));
      return signedIn;
    };

    it("opens Mi plan for who cannot book yet", async () => {
      const { screen } = await open("subscription");

      await waitFor(() =>
        expect(screen.getByRole("header", { name: "Mi plan" })).toBeOnTheScreen(),
      );
    });

    it("opens Reservar for who can", async () => {
      const { screen } = await open("booking");

      await waitFor(() => expect(screen.getByTestId("tab-booking")).toBeSelected());
    });
  });

  it("keeps the app badge on the unread count", async () => {
    const { device } = await renderSignedIn();

    await waitFor(() => expect(device.state.badgeCounts.at(-1)).toBe(3));
  });

  it("stays on Home for a push whose destination it does not know", async () => {
    const { device, screen } = await renderSignedIn();

    await act(async () => device.tap({ ...subscriptionPush, destinationType: "trainer_schedule" }));
    await fireEvent.press(screen.getByRole("tab", { name: /^Reservar$/ }));

    expect(screen.queryByText("Mi plan")).toBeNull();
  });

  // Owner, TestFlight 1.3.0: a push sent before sign-out badged the icon.
  it("keeps the app icon's badge empty while nobody is signed in", async () => {
    const device = createMemoryPushPlatform();
    const runtime = createClientRuntime(routeFetcher({}), { pushPlatform: device.platform });
    runtime.sessionManager.restore = jest.fn().mockResolvedValue(null);
    await render(<App runtime={runtime} />);

    await waitFor(() => expect(device.state.badgeCounts).toEqual([0]));
    await act(async () => device.receive());
    expect(device.state.badgeCounts).toEqual([0, 0]);
  });

  // Review of PR #400: a launch that waits for Face ID still has her session,
  // so the icon keeps the unread count until she unlocks or signs out.
  it("keeps the badge while a launch waits for Face ID", async () => {
    const device = createMemoryPushPlatform();
    const runtime = createClientRuntime(routeFetcher({}), { pushPlatform: device.platform });
    runtime.sessionManager.restore = jest.fn().mockResolvedValue(null);
    runtime.sessionManager.hasBiometricSession = jest.fn().mockResolvedValue(true);
    const screen = await render(<App runtime={runtime} />);

    await waitFor(() => expect(screen.getByText("Hola de nuevo")).toBeOnTheScreen());
    await act(async () => device.receive());
    expect(device.state.badgeCounts).toEqual([]);
  });
});
