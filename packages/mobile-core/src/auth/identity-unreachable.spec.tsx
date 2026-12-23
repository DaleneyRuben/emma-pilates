import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { Pressable } from "react-native";

import { noBiometrics } from "../testing";
import { Text } from "../ui/text";
import { MobileIdentityProvider, useMobileIdentity } from "./identity-provider";
import { createSessionManager, SessionUnreachableError } from "./session-manager";

jest.mock("../monitoring/error-reporting", () => ({ reportRecoveredError: jest.fn() }));

function Probe() {
  const identity = useMobileIdentity();
  return (
    <>
      <Text variant="cuerpo">
        {identity.status}
        {identity.session === null ? "" : `:${identity.session.role}`}
      </Text>
      <Pressable
        accessibilityLabel="Reintentar"
        accessibilityRole="button"
        onPress={identity.retryRestore}
      >
        <Text variant="boton">Reintentar</Text>
      </Pressable>
    </>
  );
}

// Audit rows 35–36: a launch that cannot check the saved session is neither
// stuck nor a sign-out; «Reintentar» asks again and enters once it answers.
describe("an unreachable launch", () => {
  it("says unreachable and enters on «Reintentar» once the server answers", async () => {
    const restore = jest
      .fn()
      .mockRejectedValueOnce(new SessionUnreachableError())
      .mockResolvedValueOnce({ accountId: "account-1", role: "client" });
    const manager = {
      ...noBiometrics,
      endLocally: jest.fn(),
      hasBiometricSession: jest.fn().mockResolvedValue(false),
      logout: jest.fn(),
      refresh: jest.fn().mockResolvedValue(null),
      restore,
      start: jest.fn(),
      unlockWithBiometrics: jest.fn(),
    };
    const screen = await render(
      <MobileIdentityProvider manager={manager}>
        <Probe />
      </MobileIdentityProvider>,
    );

    await waitFor(() => expect(screen.getByText("unreachable")).toBeOnTheScreen());
    expect(screen.queryByText("signed-out")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(screen.getByText("signed-in:client")).toBeOnTheScreen());
    expect(restore).toHaveBeenCalledTimes(2);
  });

  it("keeps the saved session through a launch with no server on a phone", async () => {
    const clear = jest.fn();
    const manager = createSessionManager({
      clearAccountCache: jest.fn(),
      credentialStore: {
        clear,
        load: jest.fn().mockResolvedValue("stored-credential"),
        save: jest.fn(),
      },
      resolveCurrent: jest
        .fn()
        .mockRejectedValueOnce(new Error("fetch failed: Could not connect to the server."))
        .mockResolvedValueOnce({ accountId: "account-1", identity: { kind: "client" } }),
      revokeCurrent: jest.fn(),
    });
    const screen = await render(
      <MobileIdentityProvider manager={manager}>
        <Probe />
      </MobileIdentityProvider>,
    );
    await waitFor(() => expect(screen.queryByText("restoring")).toBeNull());
    expect(screen.getByText("unreachable")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Reintentar" }));

    await waitFor(() => expect(screen.getByText("signed-in:client")).toBeOnTheScreen());
    expect(clear).not.toHaveBeenCalled();
  });
});
