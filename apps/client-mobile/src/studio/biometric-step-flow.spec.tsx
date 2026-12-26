import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache, createMemoryPushPlatform } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const step = { name: "Entra con Face ID" };
const notificationId = "11111111-1111-4111-8111-111111111111";

function open(welcomeSeen: boolean, device = createMemoryPushPlatform("undetermined")) {
  const fetcher = routeFetcher({
    "/api/v1/clients/current/home": () =>
      jsonResponse({ welcomeSeen, attendedThisWeek: 0, hasBooked: false, firstClass: null }),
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
    [`POST /api/v1/notifications/${notificationId}/read`]: () =>
      new Response(null, { status: 204 }),
  });
  const runtime = createClientRuntime(fetcher, {
    installationIdentifier: () => Promise.resolve("installation-1"),
    pushPlatform: device.platform,
  });
  Object.assign(runtime.sessionManager, {
    canUseBiometrics: () => true,
    isBiometricOfferPending: async () => true,
  });
  return { fetcher, screen: render(<App runtime={runtime} />) };
}

const later = (screen: Awaited<ReturnType<typeof render>>) =>
  act(async () => {
    await fireEvent.press(screen.getByRole("button", { name: "Ahora no" }));
  });

// Follow-up 377, in the whole Client app.
describe("«Entra con Face ID» before the Client app", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("stands alone, then a new Client meets the welcome with nothing over it", async () => {
    const { fetcher, screen: opening } = open(false);
    const screen = await opening;
    expect(await screen.findByRole("header", step)).toBeOnTheScreen();
    expect(screen.queryByTestId("welcome-start")).toBeNull();
    expect(screen.queryByTestId("tab-booking", { includeHiddenElements: true })).toBeNull();
    expect(fetcher).not.toHaveBeenCalled();

    await later(screen);
    await waitFor(() => expect(screen.getByTestId("welcome-start")).toBeOnTheScreen(), {
      timeout: 10_000,
    });
    expect(screen.queryByRole("header", step)).toBeNull();
    expect(screen.queryByTestId("push-permission-sheet")).toBeNull();
  });

  it("opens the push that waited for it", async () => {
    const { screen: opening } = open(
      true,
      createMemoryPushPlatform("granted", {
        launchTap: {
          notificationId,
          type: "subscription_expiring",
          destinationType: "subscription",
          destinationId: "22222222-2222-4222-8222-222222222222",
        },
      }),
    );
    const screen = await opening;
    expect(await screen.findByRole("header", step)).toBeOnTheScreen();

    await later(screen);
    await waitFor(() => expect(screen.getByTestId("subscription-hero")).toBeOnTheScreen(), {
      timeout: 10_000,
    });
  });
});
