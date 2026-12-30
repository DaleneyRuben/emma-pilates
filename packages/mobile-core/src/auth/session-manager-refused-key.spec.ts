import { createSessionManager } from "./session-manager";

const principal = {
  accountId: "account-1",
  identity: { clientId: "client-1", kind: "client" as const },
};

/** A phone locked behind its biometric key, with the session saved under it. */
function lockedPhone(readUnlockSecret: () => Promise<string | null>) {
  const kept = {
    deviceKey: "device-key" as string | null,
    session: "saved-session" as string | null,
  };
  return {
    kept,
    store: {
      canUseBiometrics: () => true,
      clear: async () => {
        kept.session = null;
      },
      forgetBiometricKey: async () => {
        kept.deviceKey = null;
      },
      hasBiometricKey: async () => kept.deviceKey !== null,
      load: async () => kept.session,
      loadBiometricDeviceKey: async () => kept.deviceKey,
      readUnlockSecret,
      save: async (credential: string) => {
        kept.session = credential;
      },
    },
  };
}

function openApp(phone: ReturnType<typeof lockedPhone>, revokeCurrent = jest.fn()) {
  const manager = createSessionManager({
    biometricKeys: {
      exchange: jest.fn().mockResolvedValue({ status: "rejected" }),
      issue: jest.fn(),
      revoke: jest.fn(),
    },
    clearAccountCache: jest.fn(),
    credentialStore: phone.store,
    installationIdentifier: async () => "installation-1",
    resolveCurrent: jest.fn().mockResolvedValue(principal),
    revokeCurrent,
  });
  return { manager, revokeCurrent };
}

// The password form follows a key that is gone. Closing the app there cannot
// be a way past it into the session saved behind the lock.
describe("the session saved behind a biometric key that is no longer valid", () => {
  it.each([
    ["another face or fingerprint was added to the phone", async () => null],
    ["the server refuses the key", async () => "unlock-secret"],
  ])("ends when %s, so the next launch asks for the password", async (_case, readUnlockSecret) => {
    const phone = lockedPhone(readUnlockSecret);
    const { manager, revokeCurrent } = openApp(phone);

    await expect(manager.unlockWithBiometrics()).resolves.toEqual({ status: "invalid" });

    expect(phone.kept).toEqual({ deviceKey: null, session: null });
    expect(revokeCurrent).toHaveBeenCalledWith("saved-session");
    await expect(openApp(phone).manager.restore()).resolves.toBeNull();
  });

  it("is off the phone before the server answers", async () => {
    const phone = lockedPhone(async () => null);
    const { manager } = openApp(
      phone,
      jest.fn(() => new Promise<void>(() => undefined)),
    );

    await expect(manager.unlockWithBiometrics()).resolves.toEqual({ status: "invalid" });

    expect(phone.kept.session).toBeNull();
  });

  it("stays, still locked, when the prompt is only cancelled", async () => {
    const phone = lockedPhone(async () => {
      throw new Error("cancelled");
    });
    const { manager, revokeCurrent } = openApp(phone);

    await expect(manager.unlockWithBiometrics()).resolves.toEqual({ status: "cancelled" });

    expect(phone.kept).toEqual({ deviceKey: "device-key", session: "saved-session" });
    expect(revokeCurrent).not.toHaveBeenCalled();
    await expect(openApp(phone).manager.restore()).resolves.toBeNull();
    await expect(openApp(phone).manager.hasBiometricSession()).resolves.toBe(true);
  });
});
