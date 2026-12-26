import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { useEffect } from "react";
import { Pressable } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { BiometricStep } from "../auth/biometric-step";
import { MobileIdentityProvider, useMobileIdentity } from "../auth/identity-provider";
import type { SessionManager } from "../auth/session-manager";
import { clearMobileQueryCache, MobileQueryProvider } from "../query/provider";
import { Text } from "../ui/text";
import { PushNotificationsProvider, usePushNotifications } from "./push-notifications";
import type { PushPlatform } from "./push-platform";

const session = { accountId: "account-1", role: "administrator" as const };

const manager = {
  canUseBiometrics: () => true,
  declineBiometricOffer: jest.fn().mockResolvedValue(undefined),
  disableBiometrics: jest.fn(),
  enableBiometrics: jest.fn().mockResolvedValue(true),
  endLocally: jest.fn(),
  getCredential: jest.fn().mockResolvedValue(null),
  hasBiometricSession: jest.fn().mockResolvedValue(false),
  isBiometricsEnabled: jest.fn().mockResolvedValue(false),
  logout: jest.fn(),
  refresh: jest.fn(),
  restore: jest.fn().mockResolvedValue(null),
  start: jest.fn().mockResolvedValue(session),
  unlockWithBiometrics: jest.fn(),
  wasBiometricOfferDeclined: jest.fn().mockResolvedValue(false),
} satisfies SessionManager;

const noop = () => () => undefined;
const platform: PushPlatform = {
  os: "ios",
  getPermissionStatus: jest.fn().mockResolvedValue("undetermined"),
  requestPermission: jest.fn().mockResolvedValue("granted"),
  prepareChannels: jest.fn().mockResolvedValue(undefined),
  getPushToken: jest.fn().mockResolvedValue("ExponentPushToken[abc]"),
  onPushTokenChange: noop,
  onNotificationReceived: noop,
  onNotificationTap: noop,
  takeLaunchTap: jest.fn().mockResolvedValue(null),
  setBadgeCount: jest.fn().mockResolvedValue(undefined),
  openSettings: jest.fn().mockResolvedValue(undefined),
};

const fetcher = jest.fn((input: RequestInfo | URL) =>
  String(input).endsWith("/unread-count")
    ? Promise.resolve(new Response(JSON.stringify({ unread: 0 }), { status: 200 }))
    : Promise.resolve(new Response(null, { status: 204 })),
) as unknown as typeof fetch;

/** As the app: the sign-in, then Face ID alone, then the home with its own offer. */
function SignInThenHome({ staff }: { staff: boolean }) {
  const identity = useMobileIdentity();
  if (identity.session === null) {
    return (
      <Pressable
        accessibilityLabel="Sign in"
        accessibilityRole="button"
        onPress={() => void identity.start("password", { offerBiometrics: true })}
      >
        <Text variant="boton">{identity.status}</Text>
      </Pressable>
    );
  }
  if (identity.biometrics.offer) return <BiometricStep />;
  return (
    <PushNotificationsProvider
      fetcher={fetcher}
      offerAfterBiometrics={staff}
      installationId={() => Promise.resolve("installation-1")}
      onOpen={jest.fn()}
      permissionReason="Te avisamos de lo que pase en el estudio."
      platform={platform}
    >
      <Home />
    </PushNotificationsProvider>
  );
}

/** Offers notifications as it loads (ADR-0067); «Avísame» asks with its own words. */
function Home() {
  const { offerPermission } = usePushNotifications();
  useEffect(() => offerPermission(), [offerPermission]);
  return (
    <Pressable
      accessibilityLabel="Avísame"
      accessibilityRole="button"
      onPress={() => offerPermission({ reason: "Te avisamos.", title: "Te avisamos" })}
    >
      <Text variant="boton">Avísame</Text>
    </Pressable>
  );
}

async function signIn(staff = false) {
  const screen = await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { height: 844, width: 390, x: 0, y: 0 },
        insets: { bottom: 34, left: 0, right: 0, top: 47 },
      }}
    >
      <MobileQueryProvider>
        <MobileIdentityProvider manager={manager}>
          <SignInThenHome staff={staff} />
        </MobileIdentityProvider>
      </MobileQueryProvider>
    </SafeAreaProvider>,
  );
  await waitFor(() => expect(screen.getByText("signed-out")).toBeOnTheScreen());
  await act(async () => {
    await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
  });
  return screen;
}

async function signInAndAnswerTheOffer(staff = false) {
  const screen = await signIn(staff);
  expect(screen.getByRole("header", { name: "Entra con Face ID" })).toBeOnTheScreen();
  expect(screen.queryByTestId("push-permission-sheet")).toBeNull();
  await act(async () => {
    await fireEvent.press(screen.getByRole("button", { name: "Ahora no" }));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
  return screen;
}

// Follow-up 340 (decision 1): in the Client app the home's notification offer
// waits until she opens the app again. In the Staff app it follows Face ID in
// the same launch (owner, 2026-12-25).
describe("the notification offer after a password sign-in", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    await AsyncStorage.clear();
    manager.wasBiometricOfferDeclined.mockResolvedValue(false);
  });

  it("waits for the next launch once Face ID was offered", async () => {
    const first = await signInAndAnswerTheOffer();
    expect(first.queryByTestId("push-permission-sheet")).toBeNull();
    await cleanup();

    // The next launch: Face ID was answered, so the home offers notifications.
    manager.wasBiometricOfferDeclined.mockResolvedValue(true);
    const next = await signIn();
    await waitFor(() => expect(next.getByTestId("push-permission-sheet")).toBeOnTheScreen());
  });

  it("follows Face ID in the same launch in the Staff app", async () => {
    const screen = await signInAndAnswerTheOffer(true);
    expect(screen.getByTestId("push-permission-sheet")).toBeOnTheScreen();
  });

  it("still asks when she taps something that needs notifications", async () => {
    const screen = await signInAndAnswerTheOffer();

    await act(async () => {
      await fireEvent.press(screen.getByRole("button", { name: "Avísame" }));
    });
    await waitFor(() => expect(screen.getByTestId("push-permission-sheet")).toBeOnTheScreen());
  });
});
