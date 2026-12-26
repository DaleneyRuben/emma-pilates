import { act, fireEvent, render } from "@testing-library/react-native";
import { Pressable } from "react-native";

import { BiometricsEnabledToast } from "./biometrics-enabled-toast";
import { MobileIdentityProvider, useMobileIdentity } from "./identity-provider";
import type { SessionManager } from "./session-manager";
import { FloatingTabBar } from "../ui/floating-tab-bar";
import { Text } from "../ui/text";

const session = { accountId: "account-1", role: "client" as const };

function managerWith(enabled: boolean) {
  return {
    canUseBiometrics: () => true,
    declineBiometricOffer: jest.fn().mockResolvedValue(undefined),
    disableBiometrics: jest.fn(),
    enableBiometrics: jest.fn().mockResolvedValue(enabled),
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

/** Perfil's switch, or «Usar Face ID» before the app. */
function TurnOn() {
  const { biometrics } = useMobileIdentity();
  return (
    <Pressable
      accessibilityLabel="Turn on"
      accessibilityRole="button"
      onPress={() => void biometrics.enable()}
    >
      <Text variant="boton">Turn on</Text>
    </Pressable>
  );
}

const tabBar = {
  descriptors: { home: { options: { title: "Inicio" } } },
  insets: { bottom: 0 },
  navigation: { dispatch: jest.fn(), emit: jest.fn(() => ({})) },
  state: { index: 0, key: "tabs", routes: [{ key: "home", name: "Inicio" }] },
};

async function turnOn(enabled: boolean) {
  const screen = await render(
    <MobileIdentityProvider manager={managerWith(enabled)}>
      <TurnOn />
      <FloatingTabBar {...tabBar} />
      <BiometricsEnabledToast />
    </MobileIdentityProvider>,
  );
  expect(screen.getByTestId("floating-tab-bar-fade")).toHaveStyle({ height: 126 });
  await act(async () => {
    await fireEvent.press(screen.getByRole("button", { name: "Turn on" }));
  });
  return screen;
}

describe("BiometricsEnabledToast", () => {
  it("confirms that biometrics were turned on", async () => {
    const screen = await turnOn(true);

    // C02l (`aviso-breve`): a compacto-600 line and no ×; it leaves on its own.
    expect(screen.getByText("Listo: la próxima vez entras con Face ID.")).toHaveStyle({
      fontSize: 14,
    });
    expect(screen.queryByRole("button", { name: "Cerrar aviso" })).toBeNull();
  });

  // C05g, E-D01d: like every toast over the bar it stands 16 pt over the
  // capsule and the fade ends under it, so it stays solid rosa profundo.
  it("stands 16 pt over the tab bar with the fade under it", async () => {
    const screen = await turnOn(true);

    expect(screen.getByTestId("biometric-enabled-toast")).toHaveStyle({ bottom: 22 + 68 + 16 });
    expect(screen.getByTestId("floating-tab-bar-fade")).toHaveStyle({ height: 22 + 68 + 16 });
  });

  it("says nothing when the prompt is cancelled", async () => {
    const screen = await turnOn(false);
    expect(screen.queryByText(/^Listo/)).toBeNull();
  });
});
