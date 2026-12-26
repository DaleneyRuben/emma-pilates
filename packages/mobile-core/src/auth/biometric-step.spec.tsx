import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { BackHandler, Dimensions, Platform } from "react-native";

import { type MobileNavigationProps, MobileApplication, type MobileRuntime } from "../application";
import { noBiometrics } from "../testing";
import { Text } from "../ui/text";
import type { MobileSession, SessionManager } from "./session-manager";

jest.mock("expo-font", () => ({ useFonts: () => [true], isLoaded: () => true }));

const hidden = { includeHiddenElements: true };
const client: MobileSession = { accountId: "account-1", role: "client" };
const title = { name: "Entra con Face ID" };

let navigation: MobileNavigationProps;
let appMounts = 0;

/** Stands for both apps' navigation: signed in it is «the app», else the sign-in. */
function Navigation(props: MobileNavigationProps) {
  navigation = props;
  if (props.role === undefined) return <Text variant="cuerpo">Sign-in</Text>;
  appMounts += 1;
  return <Text variant="cuerpo">{`App ${props.authenticationIntent?.type ?? "alone"}`}</Text>;
}

function managerWith(overrides: Partial<SessionManager> = {}) {
  let pending = false;
  return {
    ...noBiometrics,
    canUseBiometrics: () => true,
    declineBiometricOffer: jest.fn().mockResolvedValue(undefined),
    enableBiometrics: jest.fn().mockResolvedValue(true),
    endLocally: jest.fn(),
    hasBiometricSession: jest.fn().mockResolvedValue(false),
    isBiometricOfferPending: jest.fn(async () => pending),
    logout: jest.fn(),
    refresh: jest.fn(),
    restore: jest.fn().mockResolvedValue(null),
    setBiometricOfferPending: jest.fn(async (value: boolean) => {
      pending = value;
    }),
    start: jest.fn().mockResolvedValue(client),
    unlockWithBiometrics: jest.fn(),
    ...overrides,
  };
}

let openLink: (event: { url: string }) => void = () => undefined;

async function launch(sessionManager = managerWith(), kind: "client" | "staff" = "client") {
  const runtime = {
    allowedLinkHosts: ["links.emmapilates.test"],
    authenticationApi: {} as MobileRuntime["authenticationApi"],
    linkIdentityKind: kind,
    linkSource: {
      addEventListener: (_event: "url", listener: typeof openLink) => {
        openLink = listener;
        return { remove: jest.fn() };
      },
      getInitialURL: async () => null,
    },
    login: jest.fn().mockResolvedValue({ credential: "credential-1", status: "created" }),
    sessionManager,
  } satisfies MobileRuntime;
  return render(<MobileApplication Navigation={Navigation} runtime={runtime} />);
}

type Screen = Awaited<ReturnType<typeof launch>>;

async function signIn(screen: Screen) {
  await screen.findByText("Sign-in");
  await act(async () => {
    await navigation.onLogin({ email: "ana@example.com", password: "local password" });
  });
}

const press = (screen: Screen, name: string) =>
  act(async () => {
    await fireEvent.press(screen.getByRole("button", { name }));
  });

// Follow-up 377 (owner, 2026-12-25): iOS asks «Save Password?» without telling the app, so the
// offer is a screen before the app and never a sheet over it.
describe("«Entra con Face ID» between the password and the app", () => {
  beforeEach(() => {
    appMounts = 0;
  });

  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
  });

  it.each(["client", "staff"] as const)("comes before the %s app after a sign-in", async (kind) => {
    const screen = await launch(managerWith(), kind);
    await signIn(screen);

    expect(screen.getByRole("header", title)).toBeOnTheScreen();
    expect(
      screen.getByLabelText("Sirve cualquier cara guardada en el Face ID de este iPhone."),
    ).toBeOnTheScreen();
    // Nothing of the app is behind it, for a late question to stand over.
    expect(appMounts).toBe(0);
    expect(screen.queryByText("Sign-in")).toBeNull();

    await press(screen, "Usar Face ID");
    expect(screen.getByText("App alone")).toBeOnTheScreen();
    expect(screen.queryByRole("header", title)).toBeNull();
    expect(screen.getByText("Listo: la próxima vez entras con Face ID.")).toBeOnTheScreen();
  });

  it("comes after a new password from a reset link too", async () => {
    const screen = await launch();
    await screen.findByText("Sign-in");
    await act(async () => navigation.onRecoveryCredential("credential-2"));

    expect(screen.getByRole("header", title)).toBeOnTheScreen();
    expect(appMounts).toBe(0);
  });

  it("keeps «Ahora no» for good and goes on", async () => {
    const manager = managerWith();
    const screen = await launch(manager);
    await signIn(screen);
    await press(screen, "Ahora no");

    expect(manager.declineBiometricOffer).toHaveBeenCalledTimes(1);
    expect(await manager.isBiometricOfferPending()).toBe(false);
    expect(screen.getByText("App alone")).toBeOnTheScreen();
    expect(screen.queryByText(/^Listo/)).toBeNull();
  });

  it.each([
    ["cancelled", () => Promise.resolve(false)],
    ["failed", () => Promise.reject(new Error("no answer"))],
  ])("goes on without a refusal when the prompt is %s", async (_case, enable) => {
    const manager = managerWith({ enableBiometrics: jest.fn(enable) });
    const screen = await launch(manager);
    await signIn(screen);
    await press(screen, "Usar Face ID");

    expect(screen.getByText("App alone")).toBeOnTheScreen();
    expect(manager.declineBiometricOffer).not.toHaveBeenCalled();
    expect(screen.queryByText(/^Listo/)).toBeNull();
  });

  it("asks once while the prompt is open", async () => {
    let answer: (enabled: boolean) => void = () => undefined;
    const manager = managerWith({
      enableBiometrics: jest.fn(() => new Promise<boolean>((resolve) => (answer = resolve))),
    });
    const screen = await launch(manager);
    await signIn(screen);
    const button = screen.getByRole("button", { name: "Usar Face ID" });
    await act(async () => {
      const { onClick } = button.props as { onClick: (event: unknown) => void };
      onClick({ stopPropagation: () => undefined });
      onClick({ stopPropagation: () => undefined });
    });

    expect(manager.enableBiometrics).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Usar Face ID" })).toBeBusy();
    expect(screen.getByRole("button", { name: "Ahora no" })).toBeDisabled();
    // Off, but as drawn: it does not shrink while the prompt is up.
    expect(screen.getByText("Ahora no")).toHaveStyle({ fontSize: 16 });
    await act(async () => answer(true));
    expect(screen.getByText("App alone")).toBeOnTheScreen();
  });

  it.each([
    ["declined before", { wasBiometricOfferDeclined: async () => true }],
    ["already on", { isBiometricsEnabled: async () => true }],
    ["not on this phone", { canUseBiometrics: () => false }],
    [
      "seeing the app as somebody else",
      { start: async () => ({ ...client, impersonation: {} }) as MobileSession },
    ],
  ])("never comes when it is %s", async (_case, overrides) => {
    const screen = await launch(managerWith(overrides));
    await signIn(screen);

    expect(screen.getByText("App alone")).toBeOnTheScreen();
    expect(screen.queryByRole("header", title)).toBeNull();
  });

  // The app closed on this screen: she is signed in and has not answered.
  it("comes back at the next launch until she answers", async () => {
    const manager = managerWith();
    await signIn(await launch(manager));
    await cleanup();

    jest.mocked(manager.restore).mockResolvedValue(client);
    const next = await launch(manager);
    expect(await next.findByRole("header", title)).toBeOnTheScreen();
    expect(appMounts).toBe(0);
    await press(next, "Usar Face ID");
    await cleanup();

    const later = await launch(manager);
    expect(await later.findByText("App alone")).toBeOnTheScreen();
    expect(later.queryByRole("header", title)).toBeNull();
  });

  it("does not come back while she sees the app as somebody else", async () => {
    const seen = { ...client, impersonation: {} } as MobileSession;
    const manager = managerWith({ restore: jest.fn().mockResolvedValue(seen) });
    await manager.setBiometricOfferPending(true);
    const screen = await launch(manager);
    expect(await screen.findByText("App alone")).toBeOnTheScreen();
  });

  // The app was closed over the prompt itself, once the key was saved.
  it("forgets a pending offer once Face ID opened the app", async () => {
    const manager = managerWith({
      hasBiometricSession: jest.fn().mockResolvedValue(true),
      unlockWithBiometrics: jest.fn().mockResolvedValue({ session: client, status: "signed-in" }),
    });
    await manager.setBiometricOfferPending(true);
    const screen = await launch(manager);
    await screen.findByText("Sign-in");
    await act(async () => navigation.biometricLock?.onUnlock());

    expect(screen.getByText("App alone")).toBeOnTheScreen();
    expect(await manager.isBiometricOfferPending()).toBe(false);
  });

  // ADR-0112: a phone from before it that could not keep its key.
  it("keeps the offer for the next launch when the key was lost", async () => {
    const manager = managerWith({
      hasBiometricSession: jest.fn().mockResolvedValue(true),
      unlockWithBiometrics: jest
        .fn()
        .mockResolvedValue({ keyLost: true, session: client, status: "signed-in" }),
    });
    const screen = await launch(manager);
    await screen.findByText("Sign-in");
    await act(async () => navigation.biometricLock?.onUnlock());

    expect(screen.getByRole("header", title)).toBeOnTheScreen();
    expect(await manager.isBiometricOfferPending()).toBe(true);
  });

  it("does not confirm Face ID over the sign-in once the session has ended", async () => {
    let end: () => void = () => undefined;
    const screen = await launch(
      managerWith({
        onSessionEnded: (listener: () => void) => {
          end = listener;
          return () => undefined;
        },
      }),
    );
    await signIn(screen);
    await press(screen, "Usar Face ID");
    expect(screen.getByText(/^Listo/)).toBeOnTheScreen();

    await act(async () => end());
    expect(await screen.findByText("Sign-in")).toBeOnTheScreen();
    expect(screen.queryByText(/^Listo/)).toBeNull();
  });

  it("never holds a launch when the phone cannot say whether it is pending", async () => {
    const screen = await launch(
      managerWith({
        isBiometricOfferPending: jest.fn().mockRejectedValue(new Error("keychain")),
        restore: jest.fn().mockResolvedValue(client),
      }),
    );
    expect(await screen.findByText("App alone")).toBeOnTheScreen();
  });

  it("keeps a link that opened the app for after it", async () => {
    const screen = await launch();
    await signIn(screen);
    await act(async () =>
      openLink({
        url: "https://links.emmapilates.test/client/authentication/confirm-email-change?token=token-1",
      }),
    );
    expect(screen.getByRole("header", title)).toBeOnTheScreen();
    await press(screen, "Ahora no");
    expect(screen.getByText("App confirm-email-change")).toBeOnTheScreen();
  });

  it("offers the fingerprint on Android, where back is «Ahora no»", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    let back: () => unknown = () => undefined;
    jest.spyOn(BackHandler, "addEventListener").mockImplementation((_event, listener) => {
      back = () => listener({} as never);
      return { remove: jest.fn() };
    });
    const manager = managerWith();
    const screen = await launch(manager);
    await signIn(screen);

    expect(screen.getByRole("header", { name: "Entra con tu huella" })).toBeOnTheScreen();
    const action = screen.getByRole("button", { name: "Usar mi huella" });
    expect(within(action).getByTestId("button-icon-fingerprint", hidden)).toHaveProp("width", 21);
    await act(async () => {
      expect(back()).toBe(true);
    });
    expect(manager.declineBiometricOffer).toHaveBeenCalledTimes(1);
    expect(manager.logout).not.toHaveBeenCalled();
    expect(screen.getByText("App alone")).toBeOnTheScreen();
  });

  it.each([
    [390, 844, 200, 44],
    [320, 568, 132, 34],
    [834, 1194, 280, 64],
    [1194, 834, 200, 64],
  ])("draws the boards' sizes at %i × %i", async (width, height, disc, size) => {
    const window = { fontScale: 1, height, scale: 2, width };
    const before = { screen: Dimensions.get("screen"), window: Dimensions.get("window") };
    Dimensions.set({ screen: window, window });
    try {
      const screen = await launch();
      await signIn(screen);
      expect(screen.getByTestId("biometric-step-circle", hidden)).toHaveStyle({
        height: disc,
        width: disc,
      });
      expect(screen.getByRole("header", title)).toHaveStyle({ fontSize: size });
    } finally {
      await waitFor(() => Dimensions.set(before));
    }
  });
});
