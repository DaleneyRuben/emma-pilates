import AsyncStorage from "@react-native-async-storage/async-storage";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { Pressable } from "react-native";

import { BiometricOffer } from "../auth/biometric-offer";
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

// A Staff role's first home offers notifications right after the password
// sign-in, while «¿Entrar con Face ID?» is up (ADR-0067). The Client's
// «Avísame» asks with its own words (`contextual`).
function SignInThenHome({ contextual = false }: { contextual?: boolean }) {
  const identity = useMobileIdentity();
  const { offerPermission } = usePushNotifications();
  return (
    <>
      <Pressable
        accessibilityLabel="Sign in"
        accessibilityRole="button"
        onPress={() =>
          void identity.start("password", { offerBiometrics: true }).then(() => offerPermission())
        }
      >
        <Text variant="boton">{identity.status}</Text>
      </Pressable>
      {contextual ? (
        <Pressable
          accessibilityLabel="Avísame"
          accessibilityRole="button"
          onPress={() => offerPermission({ reason: "Te avisamos.", title: "Te avisamos" })}
        >
          <Text variant="boton">Avísame</Text>
        </Pressable>
      ) : null}
    </>
  );
}

const launch = ({ contextual = false, staff = false } = {}) =>
  render(
    <MobileQueryProvider>
      <MobileIdentityProvider manager={manager}>
        <PushNotificationsProvider
          fetcher={fetcher}
          offerAfterBiometrics={staff}
          installationId={() => Promise.resolve("installation-1")}
          onOpen={jest.fn()}
          permissionReason="Te avisamos de lo que pase en el estudio."
          platform={platform}
        >
          <SignInThenHome contextual={contextual} />
          <BiometricOffer settleMs={0} />
        </PushNotificationsProvider>
      </MobileIdentityProvider>
    </MobileQueryProvider>,
  );

async function signInAndAnswerTheOffer(screen: Awaited<ReturnType<typeof launch>>) {
  await waitFor(() => expect(screen.getByText("signed-out")).toBeOnTheScreen());
  await act(async () => {
    await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
  });
  await waitFor(() => expect(platform.getPermissionStatus).toHaveBeenCalled());
  expect(await screen.findByRole("header", { name: "¿Entrar con Face ID?" })).toBeOnTheScreen();
  expect(screen.queryByTestId("push-permission-sheet")).toBeNull();
  const left = screen.getByTestId("biometric-offer-sheet-modal").props.onDismiss as () => void;
  await act(async () => {
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
  });
  expect(screen.queryByRole("header", { name: "¿Entrar con Face ID?" })).toBeNull();
  // iOS says so once the sheet's slide ends.
  return left;
}

// Testing session (#5, Staff): iOS presents one modal at a time, so the
// notification sheet opened under the Face ID offer left the app frozen
// once «Ahora no» closed it. Follow-up 340 (decision 1): in the Client app
// the notification offer waits until she opens the app again. In the Staff
// app it follows the Face ID offer in the same launch (owner, 2026-12-25).
describe("the notification offer after a password sign-in", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    await AsyncStorage.clear();
    manager.wasBiometricOfferDeclined.mockResolvedValue(false);
  });

  it("waits for the next launch once «¿Entrar con Face ID?» was offered", async () => {
    const first = await launch();
    await signInAndAnswerTheOffer(first);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(first.queryByTestId("push-permission-sheet")).toBeNull();
    await cleanup();

    // The next launch: the offer was answered, so the home offers notifications.
    manager.wasBiometricOfferDeclined.mockResolvedValue(true);
    const next = await launch();
    await waitFor(() => expect(next.getByText("signed-out")).toBeOnTheScreen());
    await act(async () => {
      await fireEvent.press(next.getByRole("button", { name: "Sign in" }));
    });
    await waitFor(() => expect(next.getByTestId("push-permission-sheet")).toBeOnTheScreen());
  });

  it("follows «¿Entrar con Face ID?» in the same launch in the Staff app", async () => {
    const screen = await launch({ staff: true });
    const left = await signInAndAnswerTheOffer(screen);

    // Never while the first sheet is still leaving: iOS shows one at a time.
    expect(screen.queryByTestId("push-permission-sheet")).toBeNull();
    await act(async () => left());
    expect(screen.getByTestId("push-permission-sheet")).toBeOnTheScreen();
  });

  it("still asks when she taps something that needs notifications", async () => {
    const screen = await launch({ contextual: true });
    await signInAndAnswerTheOffer(screen);

    await act(async () => {
      await fireEvent.press(screen.getByRole("button", { name: "Avísame" }));
    });
    await waitFor(() => expect(screen.getByTestId("push-permission-sheet")).toBeOnTheScreen());
  });
});
