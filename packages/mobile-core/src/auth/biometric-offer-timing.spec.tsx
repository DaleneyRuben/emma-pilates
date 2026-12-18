import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { AppState, type AppStateStatus, Pressable } from "react-native";

import { BiometricOffer } from "./biometric-offer";
import { MobileIdentityProvider, useMobileIdentity } from "./identity-provider";
import type { SessionManager } from "./session-manager";
import { Text } from "../ui/text";

const session = { accountId: "account-1", role: "client" as const };

const manager = () =>
  ({
    canUseBiometrics: () => true,
    declineBiometricOffer: jest.fn().mockResolvedValue(undefined),
    disableBiometrics: jest.fn(),
    enableBiometrics: jest.fn(),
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
  }) satisfies SessionManager;

function SignIn() {
  const identity = useMobileIdentity();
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

const offerTitle = { name: "¿Entrar con Face ID?" };

// Follow-up 340 (C01q, E-A11a): the offer opens on her first screen once the
// sign-in has settled, never while the system's «Save Password?» is up: iOS
// makes the app inactive while it asks, and the offer waits until it is
// active again.
describe("when «¿Entrar con Face ID?» opens", () => {
  let changeState: (state: AppStateStatus) => void = () => undefined;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(AppState, "addEventListener").mockImplementation((_type, listener) => {
      changeState = listener as (state: AppStateStatus) => void;
      return { remove: jest.fn() };
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  async function signIn() {
    const screen = await render(
      <MobileIdentityProvider manager={manager()}>
        <SignIn />
        <BiometricOffer />
      </MobileIdentityProvider>,
    );
    await waitFor(() => expect(screen.getByText("signed-out")).toBeOnTheScreen());
    await act(async () => {
      await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
    });
    return screen;
  }

  it("waits a moment after the sign-in", async () => {
    const screen = await signIn();

    expect(screen.queryByRole("header", offerTitle)).toBeNull();
    await act(async () => {
      jest.advanceTimersByTime(1_500);
    });
    expect(screen.getByRole("header", offerTitle)).toBeOnTheScreen();
  });

  it("waits while the phone asks to save the password", async () => {
    const screen = await signIn();
    await act(async () => {
      jest.advanceTimersByTime(500);
      changeState("inactive");
      jest.advanceTimersByTime(5_000);
    });
    expect(screen.queryByRole("header", offerTitle)).toBeNull();

    await act(async () => {
      changeState("active");
      jest.advanceTimersByTime(1_000);
    });
    expect(screen.queryByRole("header", offerTitle)).toBeNull();
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(screen.getByRole("header", offerTitle)).toBeOnTheScreen();
  });
});
