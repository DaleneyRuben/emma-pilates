import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { Pressable } from "react-native";

import { BiometricOffer } from "./biometric-offer";
import { MobileIdentityProvider, useMobileIdentity } from "./identity-provider";
import type { SessionManager } from "./session-manager";
import { FloatingTabBar } from "../ui/floating-tab-bar";
import { Text } from "../ui/text";

const session = { accountId: "account-1", role: "client" as const };

function managerWith(enableBiometrics: jest.Mock) {
  return {
    canUseBiometrics: () => true,
    declineBiometricOffer: jest.fn().mockResolvedValue(undefined),
    disableBiometrics: jest.fn(),
    enableBiometrics,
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
}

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

const tabBar = {
  descriptors: { home: { options: { title: "Inicio" } } },
  insets: { bottom: 0 },
  navigation: { dispatch: jest.fn(), emit: jest.fn(() => ({})) },
  state: { index: 0, key: "tabs", routes: [{ key: "home", name: "Inicio" }] },
};

async function signInWith(manager: SessionManager) {
  const screen = await render(
    <MobileIdentityProvider manager={manager}>
      <SignIn />
      <FloatingTabBar {...tabBar} />
      <BiometricOffer settleMs={0} />
    </MobileIdentityProvider>,
  );
  await waitFor(() => expect(screen.getByText("signed-out")).toBeOnTheScreen());
  await act(async () => {
    await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
  });
  // Follow-up 340: the offer opens once the sign-in settles.
  await screen.findByRole("header", { name: "¿Entrar con Face ID?" });
  return screen;
}

describe("BiometricOffer", () => {
  it("shows the offer after a password sign-in and confirms with a toast", async () => {
    const manager = managerWith(jest.fn().mockResolvedValue(true));
    const screen = await signInWith(manager);

    expect(screen.getByRole("header", { name: "¿Entrar con Face ID?" })).toBeOnTheScreen();
    await act(async () => {
      await fireEvent.press(screen.getByRole("button", { name: "Usar Face ID" }));
    });

    expect(manager.enableBiometrics).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("header", { name: "¿Entrar con Face ID?" })).toBeNull();
    // C02l (`aviso-breve`): a compacto-600 line and no ×; it leaves on its own.
    expect(screen.getByText("Listo: la próxima vez entras con Face ID.")).toHaveStyle({
      fontSize: 14,
    });
    expect(screen.queryByRole("button", { name: "Cerrar aviso" })).toBeNull();
  });

  // C05g, E-D01d: like every toast over the bar it stands 16 pt over the
  // capsule and the fade ends under it, so it stays solid rosa profundo.
  it("stands its toast 16 pt over the tab bar with the fade under it", async () => {
    const screen = await signInWith(managerWith(jest.fn().mockResolvedValue(true)));
    expect(screen.getByTestId("floating-tab-bar-fade")).toHaveStyle({ height: 126 });

    await act(async () => {
      await fireEvent.press(screen.getByRole("button", { name: "Usar Face ID" }));
    });

    expect(screen.getByTestId("biometric-enabled-toast")).toHaveStyle({ bottom: 22 + 68 + 16 });
    expect(screen.getByTestId("floating-tab-bar-fade")).toHaveStyle({ height: 22 + 68 + 16 });
  });

  it("closes without a toast when the prompt is cancelled", async () => {
    const screen = await signInWith(managerWith(jest.fn().mockResolvedValue(false)));

    await act(async () => {
      await fireEvent.press(screen.getByRole("button", { name: "Usar Face ID" }));
    });

    expect(screen.queryByRole("header", { name: "¿Entrar con Face ID?" })).toBeNull();
    expect(screen.queryByText(/^Listo/)).toBeNull();
  });

  it("remembers «Ahora no»", async () => {
    const manager = managerWith(jest.fn());
    const screen = await signInWith(manager);

    await act(async () => {
      await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    });

    expect(manager.declineBiometricOffer).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("header", { name: "¿Entrar con Face ID?" })).toBeNull();
  });
});
