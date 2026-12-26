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
    enableBiometrics: async () => true,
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

  // C02l: the toast stands over the tab bar, and the welcome has none.
  it("confirms Face ID on the home, once the welcome is over", async () => {
    const { screen: opening } = open(false);
    const screen = await opening;
    await act(async () => {
      await fireEvent.press(await screen.findByRole("button", { name: "Usar Face ID" }));
    });
    const start = await screen.findByTestId("welcome-start");
    expect(screen.queryByTestId("biometric-enabled-toast")).toBeNull();

    await fireEvent.press(start);
    expect(await screen.findByTestId("biometric-enabled-toast")).toBeOnTheScreen();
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

  it("holds the toast while it is not known whether the welcome comes", async () => {
    const { fetcher, screen: opening } = open(false);
    const screen = await opening;
    jest.mocked(fetcher).mockImplementation(() => new Promise(() => undefined));
    await act(async () => {
      await fireEvent.press(await screen.findByRole("button", { name: "Usar Face ID" }));
    });
    expect(
      await screen.findByTestId("tab-booking", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("biometric-enabled-toast")).toBeNull();
  });

  it("confirms Face ID after a link's own screen, not over it", async () => {
    const home = () =>
      jsonResponse({ welcomeSeen: true, attendedThisWeek: 0, hasBooked: false, firstClass: null });
    const runtime = createClientRuntime(routeFetcher({ "/api/v1/clients/current/home": home }));
    Object.assign(runtime.sessionManager, {
      canUseBiometrics: () => true,
      enableBiometrics: async () => true,
      isBiometricOfferPending: async () => true,
    });
    runtime.linkSource.getInitialURL = async () =>
      "https://links.emmapilates.test/client/authentication/confirm-email-change?token=secret";
    runtime.authenticationApi.completeEmailChange = jest
      .fn()
      .mockResolvedValue({ status: "changed" });
    const screen = await render(<App runtime={runtime} />);
    await act(async () => {
      await fireEvent.press(await screen.findByRole("button", { name: "Usar Face ID" }));
    });

    const done = await screen.findByRole("button", { name: "Ir al inicio" });
    expect(screen.queryByTestId("biometric-enabled-toast")).toBeNull();
    await fireEvent.press(done);
    expect(await screen.findByTestId("biometric-enabled-toast")).toBeOnTheScreen();
  });

  // The step replaces the navigation, and with it what it remembered of the link.
  it("does not open again a link she had already answered signed out", async () => {
    const home = () =>
      jsonResponse({ welcomeSeen: true, attendedThisWeek: 0, hasBooked: false, firstClass: null });
    const runtime = createClientRuntime(routeFetcher({ "/api/v1/clients/current/home": home }));
    Object.assign(runtime.sessionManager, { canUseBiometrics: () => true });
    runtime.sessionManager.restore.mockResolvedValue(null);
    runtime.sessionManager.start.mockResolvedValue({ accountId: "account-1", role: "client" });
    runtime.login.mockResolvedValue({ credential: "credential-1", status: "created" });
    runtime.linkSource.getInitialURL = async () =>
      "https://links.emmapilates.test/client/authentication/confirm-email-change?token=secret";
    runtime.authenticationApi.completeEmailChange = jest
      .fn()
      .mockResolvedValue({ status: "changed" });
    const screen = await render(<App runtime={runtime} />);

    await fireEvent.press(await screen.findByRole("button", { name: "Continuar" }));
    await fireEvent.changeText(await screen.findByTestId("login-email"), "ana@example.com");
    await fireEvent.changeText(screen.getByTestId("login-password"), "local password");
    await fireEvent.press(screen.getByTestId("login-submit"));
    expect(await screen.findByRole("header", step)).toBeOnTheScreen();
    await later(screen);

    await waitFor(() => expect(screen.getByTestId("tab-booking")).toBeOnTheScreen(), {
      timeout: 10_000,
    });
    expect(runtime.authenticationApi.completeEmailChange).toHaveBeenCalledTimes(1);
  });
});
