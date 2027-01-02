import { act, fireEvent, render, waitFor } from "@testing-library/react-native";
import { Linking, Platform } from "react-native";

import { MobileIdentityProvider } from "../auth/identity-provider";
import type { SessionManager } from "../auth/session-manager";
import { BiometricSwitchRow } from "./biometric-switch-row";

jest.mock("../monitoring/error-reporting", () => ({ reportRecoveredError: jest.fn() }));

const session = { accountId: "account-1", role: "client" as const };

function managerWith(overrides: Partial<SessionManager> = {}): SessionManager {
  return {
    canUseBiometrics: () => true,
    declineBiometricOffer: jest.fn(),
    disableBiometrics: jest.fn().mockResolvedValue(undefined),
    enableBiometrics: jest.fn().mockResolvedValue(true),
    endLocally: jest.fn(),
    getCredential: jest.fn().mockResolvedValue("credential"),
    hasBiometricSession: jest.fn().mockResolvedValue(false),
    isBiometricsEnabled: jest.fn().mockResolvedValue(false),
    logout: jest.fn(),
    refresh: jest.fn(),
    restore: jest.fn().mockResolvedValue(session),
    start: jest.fn(),
    unlockWithBiometrics: jest.fn(),
    wasBiometricOfferDeclined: jest.fn().mockResolvedValue(false),
    ...overrides,
  };
}

async function renderRow(manager: SessionManager) {
  const screen = await render(
    <MobileIdentityProvider manager={manager}>
      <BiometricSwitchRow />
    </MobileIdentityProvider>,
  );
  await waitFor(() => expect(manager.restore).toHaveBeenCalled());
  return screen;
}

// «El interruptor de B»: Perfil turns biometrics on and off on this phone.
describe("BiometricSwitchRow", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("turns Face ID on and off", async () => {
    const manager = managerWith();
    const screen = await renderRow(manager);

    const toggle = await screen.findByRole("switch", { name: "Entrar con Face ID" });
    expect(toggle).not.toBeChecked();
    // C18h1, C18h2, owner Q3: the row has no subtitle, on or off.
    expect(screen.queryByText("Sin escribir tu contraseña")).toBeNull();
    expect(screen.getByTestId("glyph-faceId", { includeHiddenElements: true })).toBeOnTheScreen();
    // Audit SE-02 / CH-14 (E-F01, C18h1): the 40 pt 100 disc of the Perfil rows
    // with a 20 pt glyph, the row padded 8/12.
    expect(screen.getByTestId("biometric-switch-disc")).toHaveStyle({
      backgroundColor: "#EFE1DD",
      height: 40,
      width: 40,
    });
    expect(screen.getByTestId("glyph-faceId", { includeHiddenElements: true })).toHaveProp(
      "width",
      20,
    );
    expect(screen.getByTestId("biometric-switch-row")).toHaveStyle({
      gap: 10,
      minHeight: 60,
      paddingVertical: 8,
    });
    // Audit CH-14 (C18h1): the board's own switch, an outlined 48 × 28 track
    // with the 600 knob while off, filled in 600 with a white knob while on.
    expect(screen.getByTestId("switch-track")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderColor: "#93615D",
      borderWidth: 1.5,
      height: 28,
      width: 48,
    });
    expect(screen.getByTestId("switch-thumb")).toHaveStyle({ backgroundColor: "#93615D" });

    await act(async () => {
      await fireEvent.press(toggle);
    });
    expect(manager.enableBiometrics).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("switch", { name: "Entrar con Face ID" })).toBeChecked();
    expect(screen.getByTestId("switch-track")).toHaveStyle({ backgroundColor: "#93615D" });
    expect(screen.queryByText(/^Sirve cualquier cara/)).toBeNull();

    await act(async () => {
      await fireEvent.press(screen.getByRole("switch", { name: "Entrar con Face ID" }));
    });
    expect(manager.disableBiometrics).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("switch", { name: "Entrar con Face ID" })).not.toBeChecked();
  });

  it("names the fingerprint on Android", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const screen = await renderRow(managerWith());

    expect(await screen.findByRole("switch", { name: "Entrar con huella" })).toBeOnTheScreen();
  });

  it("keeps the fingerprint note off the row on Android (owner Q3)", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const screen = await renderRow(
      managerWith({ hasBiometricSession: jest.fn().mockResolvedValue(true) }),
    );

    expect(await screen.findByRole("switch", { name: "Entrar con huella" })).toBeChecked();
    expect(screen.queryByText(/^Sirve cualquier huella/)).toBeNull();
  });

  it("draws nothing on a phone without biometrics", async () => {
    const screen = await renderRow(managerWith({ canUseBiometrics: () => false }));

    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("keeps the switch on when turning it off fails", async () => {
    const manager = managerWith({
      disableBiometrics: jest.fn().mockRejectedValue(new Error("keychain")),
      hasBiometricSession: jest.fn().mockResolvedValue(true),
    });
    const screen = await renderRow(manager);
    const toggle = await screen.findByRole("switch", { name: "Entrar con Face ID" });

    await act(async () => {
      await fireEvent.press(toggle);
    });

    expect(screen.getByRole("switch", { name: "Entrar con Face ID" })).toBeChecked();
  });

  // Owner, TestFlight 1.3.0: iOS refuses Face ID to an app whose permission
  // is off, and only Settings turns it back on.
  it("sends to Settings when iOS no longer lets the app use Face ID", async () => {
    const openSettings = jest.spyOn(Linking, "openSettings").mockResolvedValue(undefined);
    const manager = managerWith({
      canUseBiometrics: () => false,
      isBiometricRefusedBySystem: jest.fn().mockResolvedValue(true),
    });
    const screen = await renderRow(manager);

    const toggle = await screen.findByRole("switch", { name: "Entrar con Face ID" });
    await act(async () => {
      await fireEvent.press(toggle);
    });

    expect(manager.enableBiometrics).not.toHaveBeenCalled();
    expect(toggle).not.toBeChecked();
    expect(screen.getByText("Face ID está desactivado")).toBeOnTheScreen();
    expect(screen.getByText("Permite que la app lo use en Ajustes.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Abrir Ajustes" }));
    expect(openSettings).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Face ID está desactivado")).toBeNull();
  });

  // Boards E-F01i and C18h7: the brand's card in the middle, not Android's alert.
  it("says on the brand's card that no fingerprint is saved, and opens the security settings", async () => {
    jest.replaceProperty(Platform, "OS", "android");
    const sendIntent = jest.spyOn(Linking, "sendIntent").mockResolvedValue(undefined);
    const screen = await renderRow(
      managerWith({
        canUseBiometrics: () => false,
        isBiometricRefusedBySystem: jest.fn().mockResolvedValue(true),
      }),
    );
    const press = async () =>
      fireEvent.press(await screen.findByRole("switch", { name: "Entrar con huella" }));
    const title = "Tu huella no está disponible";

    await press();
    expect(screen.getByText(title)).toBeOnTheScreen();
    expect(
      screen.getByText("Guarda una en los ajustes de seguridad del celular."),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("alert-card")).toHaveStyle({ borderRadius: 24, maxWidth: 342 });

    await fireEvent.press(screen.getByRole("button", { name: "Ahora no" }));
    expect(screen.queryByText(title)).toBeNull();
    // Android's back button answers «Ahora no» too.
    await press();
    await fireEvent(screen.getByTestId("alert-card-modal"), "requestClose");
    expect(screen.queryByText(title)).toBeNull();
    expect(sendIntent).not.toHaveBeenCalled();

    await press();
    await fireEvent.press(screen.getByRole("button", { name: "Abrir ajustes" }));
    expect(sendIntent).toHaveBeenCalledWith("android.settings.SECURITY_SETTINGS");
    expect(screen.queryByText(title)).toBeNull();
  });

  // Review of PR #399: a Face ID locked out or no longer set up is not the
  // app's permission, so Settings for the app would not help.
  it("says Face ID is unavailable when the app's permission is not the reason", async () => {
    const manager = managerWith({
      canUseBiometrics: () => false,
      wasBiometricSupportSeen: jest.fn().mockResolvedValue(true),
    });
    const screen = await renderRow(manager);

    const toggle = await screen.findByRole("switch", { name: "Entrar con Face ID" });
    await act(async () => {
      await fireEvent.press(toggle);
    });

    expect(manager.enableBiometrics).not.toHaveBeenCalled();
    expect(screen.getByText("Face ID no está disponible")).toBeOnTheScreen();
    expect(
      screen.getByText("Revisa Face ID en los ajustes del iPhone e intenta de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Ahora no" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.queryByText("Face ID no está disponible")).toBeNull();
  });
});
