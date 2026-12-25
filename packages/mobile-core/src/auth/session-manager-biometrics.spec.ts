import { createSessionManager } from "./session-manager";

const principal = {
  accountId: "account-1",
  identity: { clientId: "client-1", kind: "client" as const },
};
const session = { accountId: "account-1", role: "client" };

function biometricStore(overrides: Record<string, unknown> = {}) {
  return {
    canUseBiometrics: jest.fn(() => true),
    clear: jest.fn(),
    confirmBiometrics: jest.fn().mockResolvedValue(true),
    declineBiometricOffer: jest.fn(),
    forgetBiometricKey: jest.fn(),
    forgetLegacyBiometricSession: jest.fn(),
    hasBiometricKey: jest.fn().mockResolvedValue(true),
    hasLegacyBiometricSession: jest.fn().mockResolvedValue(false),
    load: jest.fn().mockResolvedValue(null),
    loadBiometricDeviceKey: jest.fn().mockResolvedValue("device-key"),
    loadLegacyBiometricSession: jest.fn().mockResolvedValue("legacy-credential"),
    readUnlockSecret: jest.fn().mockResolvedValue("unlock-secret"),
    replaceBiometricDeviceKey: jest.fn(),
    save: jest.fn(),
    saveBiometricKey: jest.fn(),
    wasBiometricOfferDeclined: jest.fn().mockResolvedValue(false),
    ...overrides,
  };
}

function keyApi(overrides: Record<string, unknown> = {}) {
  return {
    exchange: jest.fn().mockResolvedValue({
      credential: "new-credential",
      deviceKey: "next-key",
      status: "created",
    }),
    issue: jest.fn().mockResolvedValue({ deviceKey: "issued-key", unlockSecret: "issued-secret" }),
    revoke: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function managerWith(
  credentialStore: ReturnType<typeof biometricStore>,
  biometricKeys = keyApi(),
  resolveCurrent = jest.fn().mockResolvedValue(principal),
) {
  const revokeCurrent = jest.fn();
  const manager = createSessionManager({
    biometricKeys,
    clearAccountCache: jest.fn(),
    credentialStore,
    installationIdentifier: async () => "installation-1",
    resolveCurrent,
    revokeCurrent,
  });
  return { manager, revokeCurrent };
}

describe("createSessionManager biometric key", () => {
  it("asks for a key with the active session and keeps it behind the prompt", async () => {
    const store = biometricStore();
    const api = keyApi();
    const { manager } = managerWith(store, api);
    await manager.start("password-credential");

    await expect(manager.enableBiometrics()).resolves.toBe(true);

    expect(api.issue).toHaveBeenCalledWith({
      clientIdentifier: "installation-1",
      credential: "password-credential",
    });
    expect(store.saveBiometricKey).toHaveBeenCalledWith({
      deviceKey: "issued-key",
      unlockSecret: "issued-secret",
    });
    expect(store.confirmBiometrics).toHaveBeenCalledTimes(1);
  });

  it("enables nothing when the server issues no key", async () => {
    const store = biometricStore();
    const { manager } = managerWith(
      store,
      keyApi({ issue: jest.fn().mockRejectedValue(new Error("offline")) }),
    );
    await manager.start("password-credential");

    await expect(manager.enableBiometrics()).resolves.toBe(false);
    expect(store.saveBiometricKey).not.toHaveBeenCalled();
  });

  it.each([
    ["the prompt is cancelled", { saveBiometricKey: jest.fn().mockRejectedValue(new Error("x")) }],
    ["the key reads back empty", { confirmBiometrics: jest.fn().mockResolvedValue(false) }],
  ])("turns the new key off again when %s", async (_case, overrides) => {
    const store = biometricStore(overrides);
    const api = keyApi();
    const { manager } = managerWith(store, api);
    await manager.start("password-credential");

    await expect(manager.enableBiometrics()).resolves.toBe(false);
    expect(api.revoke).toHaveBeenCalledWith({
      clientIdentifier: "installation-1",
      deviceKey: "issued-key",
    });
    expect(store.forgetBiometricKey).toHaveBeenCalled();
  });

  it("does not wait for the server to forget a key whose prompt was cancelled", async () => {
    const store = biometricStore({
      confirmBiometrics: jest.fn().mockRejectedValue(new Error("cancelled")),
    });
    const api = keyApi({ revoke: jest.fn(() => new Promise(() => undefined)) });
    const { manager } = managerWith(store, api);
    await manager.start("password-credential");

    await expect(manager.enableBiometrics()).resolves.toBe(false);
    expect(store.forgetBiometricKey).toHaveBeenCalled();
    expect(api.revoke).toHaveBeenCalledTimes(1);
  });

  it("enables nothing without an active session", async () => {
    const store = biometricStore();
    const api = keyApi();

    await expect(managerWith(store, api).manager.enableBiometrics()).resolves.toBe(false);
    expect(api.issue).not.toHaveBeenCalled();
  });

  it("turns biometrics off on the server and forgets the key, even offline", async () => {
    const store = biometricStore();
    const api = keyApi({ revoke: jest.fn().mockRejectedValue(new Error("offline")) });

    await managerWith(store, api).manager.disableBiometrics();

    expect(api.revoke).toHaveBeenCalledWith({
      clientIdentifier: "installation-1",
      deviceKey: "device-key",
    });
    expect(store.forgetBiometricKey).toHaveBeenCalled();
  });

  it("keeps the key when the person signs out", async () => {
    const store = biometricStore({ load: jest.fn().mockResolvedValue("credential") });
    const { manager, revokeCurrent } = managerWith(store);

    await manager.logout(session as never);

    expect(revokeCurrent).toHaveBeenCalledWith("credential");
    expect(store.clear).toHaveBeenCalled();
    expect(store.forgetBiometricKey).not.toHaveBeenCalled();
  });

  it("forgets a key left on the phone when someone signs in with a password", async () => {
    const store = biometricStore();

    await managerWith(store).manager.start("password-credential");

    expect(store.forgetBiometricKey).toHaveBeenCalled();
  });

  it("unlocks with the key, keeps the new session and the next key", async () => {
    const store = biometricStore();
    const api = keyApi();
    const { manager } = managerWith(store, api);

    await expect(manager.unlockWithBiometrics()).resolves.toEqual({
      session,
      status: "signed-in",
    });

    expect(api.exchange).toHaveBeenCalledWith({
      clientIdentifier: "installation-1",
      deviceKey: "device-key",
      unlockSecret: "unlock-secret",
    });
    expect(store.replaceBiometricDeviceKey).toHaveBeenCalledWith("next-key");
    expect(store.save).toHaveBeenCalledWith("new-credential");
    await expect(manager.getCredential()).resolves.toBe("new-credential");
  });

  // Owner, 2026-11-23: with a key on the phone every launch asks first.
  it("opens no saved session on launch while a key waits", async () => {
    const store = biometricStore({ load: jest.fn().mockResolvedValue("saved-credential") });
    const resolveCurrent = jest.fn().mockResolvedValue(principal);

    await expect(
      managerWith(store, keyApi(), resolveCurrent).manager.restore(),
    ).resolves.toBeNull();
    expect(resolveCurrent).not.toHaveBeenCalled();
  });

  it("ends the session saved before the unlock, so sessions do not pile up", async () => {
    const store = biometricStore({ load: jest.fn().mockResolvedValue("saved-credential") });
    const { manager, revokeCurrent } = managerWith(store);

    await manager.unlockWithBiometrics();

    expect(revokeCurrent).toHaveBeenCalledWith("saved-credential");
  });

  // The app registers the phone for pushes as soon as she is in: a sign-out
  // that lands after it would turn the phone off.
  it("lets the saved session end before she is in", async () => {
    const store = biometricStore({ load: jest.fn().mockResolvedValue("old-credential") });
    const { manager, revokeCurrent } = managerWith(store);
    let ended: () => void = () => undefined;
    revokeCurrent.mockReturnValue(
      new Promise<void>((resolve) => {
        ended = resolve;
      }),
    );
    const isIn = jest.fn();

    const unlocked = manager.unlockWithBiometrics().then(isIn);
    await new Promise<void>((resolve) => setImmediate(() => resolve()));
    expect(revokeCurrent).toHaveBeenCalledWith("old-credential");
    expect(isIn).not.toHaveBeenCalled();

    ended();
    await unlocked;
    expect(isIn).toHaveBeenCalledWith({ session, status: "signed-in" });
  });

  it("opens the app after five seconds when the saved session never ends", async () => {
    jest.useFakeTimers();
    try {
      const store = biometricStore({ load: jest.fn().mockResolvedValue("old-credential") });
      const { manager, revokeCurrent } = managerWith(store);
      revokeCurrent.mockReturnValue(new Promise(() => undefined));

      const settled = expect(manager.unlockWithBiometrics()).resolves.toEqual({
        session,
        status: "signed-in",
      });
      await jest.advanceTimersByTimeAsync(5_000);
      await settled;
    } finally {
      jest.useRealTimers();
    }
  });

  it("gives up on a server that opens the key but never says who she is", async () => {
    jest.useFakeTimers();
    try {
      const { manager } = managerWith(
        biometricStore(),
        keyApi(),
        jest.fn(() => new Promise(() => undefined)) as never,
      );
      const settled = expect(manager.unlockWithBiometrics()).resolves.toEqual({ status: "failed" });
      await jest.advanceTimersByTimeAsync(15_000);
      await settled;
    } finally {
      jest.useRealTimers();
    }
  });

  it("ignores an answer that comes after somebody signed in with a password", async () => {
    jest.useFakeTimers();
    try {
      let answerLate: (value: typeof principal) => void = () => undefined;
      const resolveCurrent = jest
        .fn()
        .mockReturnValueOnce(
          new Promise((resolve) => {
            answerLate = resolve;
          }),
        )
        .mockResolvedValue(principal);
      const { manager } = managerWith(biometricStore(), keyApi(), resolveCurrent);
      const unlocking = manager.unlockWithBiometrics();
      await jest.advanceTimersByTimeAsync(15_000);
      await unlocking;
      await manager.start("password-credential");

      answerLate(principal);
      await jest.advanceTimersByTimeAsync(0);

      await expect(manager.getCredential()).resolves.toBe("password-credential");
    } finally {
      jest.useRealTimers();
    }
  });

  it("ends the saved session too when «Usar otra cuenta» forgets the key", async () => {
    const store = biometricStore({ load: jest.fn().mockResolvedValue("saved-credential") });
    const { manager, revokeCurrent } = managerWith(store);

    await manager.disableBiometrics();

    expect(revokeCurrent).toHaveBeenCalledWith("saved-credential");
    expect(store.clear).toHaveBeenCalled();
  });

  it("keeps the active session when Perfil turns biometrics off", async () => {
    const store = biometricStore();
    const { manager, revokeCurrent } = managerWith(store);
    await manager.start("password-credential");

    await manager.disableBiometrics();

    expect(revokeCurrent).not.toHaveBeenCalled();
    expect(store.clear).not.toHaveBeenCalled();
  });

  it("forgets the key on this phone only, for a password the server changed", async () => {
    const store = biometricStore();
    const api = keyApi();

    await managerWith(store, api).manager.forgetBiometricsLocally?.();

    expect(store.forgetBiometricKey).toHaveBeenCalled();
    expect(api.revoke).not.toHaveBeenCalled();
  });

  it("stays locked when the prompt is cancelled", async () => {
    const store = biometricStore({
      readUnlockSecret: jest.fn().mockRejectedValue(new Error("User canceled")),
    });
    const api = keyApi();

    await expect(managerWith(store, api).manager.unlockWithBiometrics()).resolves.toEqual({
      status: "cancelled",
    });
    expect(api.exchange).not.toHaveBeenCalled();
    expect(store.forgetBiometricKey).not.toHaveBeenCalled();
  });

  it.each([
    [
      "the server no longer knows the key",
      {},
      keyApi({ exchange: jest.fn().mockResolvedValue({ status: "rejected" }) }),
    ],
    [
      "the phone lost the unlock secret",
      { readUnlockSecret: jest.fn().mockResolvedValue(null) },
      keyApi(),
    ],
  ])("forgets the key when %s", async (_case, overrides, api) => {
    const store = biometricStore(overrides);

    await expect(managerWith(store, api).manager.unlockWithBiometrics()).resolves.toEqual({
      status: "invalid",
    });
    expect(store.forgetBiometricKey).toHaveBeenCalled();
  });

  it.each([
    ["the network fails", jest.fn().mockRejectedValue(new TypeError("Network request failed"))],
    [
      "the server throttles",
      jest.fn().mockResolvedValue({ retryAfterSeconds: 30, status: "throttled" }),
    ],
  ])("keeps the key and reports a failure when %s", async (_case, exchange) => {
    const store = biometricStore();

    await expect(
      managerWith(store, keyApi({ exchange })).manager.unlockWithBiometrics(),
    ).resolves.toEqual({ status: "failed" });
    expect(store.forgetBiometricKey).not.toHaveBeenCalled();
  });

  it("reports the device's ability, the stored state, and a declined offer", async () => {
    const store = biometricStore({ wasBiometricOfferDeclined: jest.fn().mockResolvedValue(true) });
    const { manager } = managerWith(store);

    expect(manager.canUseBiometrics()).toBe(true);
    await expect(manager.isBiometricsEnabled()).resolves.toBe(true);
    await expect(manager.wasBiometricOfferDeclined()).resolves.toBe(true);
    await manager.declineBiometricOffer();
    expect(store.declineBiometricOffer).toHaveBeenCalledTimes(1);
  });

  it("offers nothing on a store without biometrics", async () => {
    const manager = createSessionManager({
      clearAccountCache: jest.fn(),
      credentialStore: { clear: jest.fn(), load: jest.fn(), save: jest.fn() },
      resolveCurrent: jest.fn(),
      revokeCurrent: jest.fn(),
    });

    expect(manager.canUseBiometrics()).toBe(false);
    await expect(manager.isBiometricsEnabled()).resolves.toBe(false);
    await expect(manager.wasBiometricOfferDeclined()).resolves.toBe(false);
  });
});

// Phones that turned biometrics on under PR #372 hold the session itself
// behind the prompt; their next unlock moves them to a key.
describe("createSessionManager biometric session from before ADR-0112", () => {
  const legacyStore = (overrides: Record<string, unknown> = {}) =>
    biometricStore({
      hasBiometricKey: jest.fn().mockResolvedValue(false),
      hasLegacyBiometricSession: jest.fn().mockResolvedValue(true),
      ...overrides,
    });

  it("counts as biometrics turned on", async () => {
    await expect(managerWith(legacyStore()).manager.hasBiometricSession()).resolves.toBe(true);
  });

  it("signs in with the old session and moves the phone to a key", async () => {
    const store = legacyStore();
    const api = keyApi();
    const { manager } = managerWith(store, api);

    await expect(manager.unlockWithBiometrics()).resolves.toEqual({
      session,
      status: "signed-in",
    });

    expect(store.loadLegacyBiometricSession).toHaveBeenCalled();
    expect(store.save).toHaveBeenCalledWith("legacy-credential");
    expect(store.forgetLegacyBiometricSession).toHaveBeenCalled();
    expect(api.issue).toHaveBeenCalledWith({
      clientIdentifier: "installation-1",
      credential: "legacy-credential",
    });
    expect(store.saveBiometricKey).toHaveBeenCalled();
    expect(store.confirmBiometrics).not.toHaveBeenCalled();
    expect(api.exchange).not.toHaveBeenCalled();
  });

  it("stays signed in without biometrics when no key can be stored", async () => {
    const store = legacyStore({ saveBiometricKey: jest.fn().mockRejectedValue(new Error("x")) });

    await expect(managerWith(store).manager.unlockWithBiometrics()).resolves.toEqual({
      keyLost: true,
      session,
      status: "signed-in",
    });
  });

  it("stays locked when the old prompt is cancelled", async () => {
    const store = legacyStore({
      loadLegacyBiometricSession: jest.fn().mockRejectedValue(new Error("User canceled")),
    });

    await expect(managerWith(store).manager.unlockWithBiometrics()).resolves.toEqual({
      status: "cancelled",
    });
    expect(store.forgetLegacyBiometricSession).not.toHaveBeenCalled();
  });

  it("forgets an old session the server already ended", async () => {
    const store = legacyStore();
    const { manager } = managerWith(store, keyApi(), jest.fn().mockResolvedValue(null));

    await expect(manager.unlockWithBiometrics()).resolves.toEqual({ status: "invalid" });
    expect(store.forgetLegacyBiometricSession).toHaveBeenCalled();
  });
});
