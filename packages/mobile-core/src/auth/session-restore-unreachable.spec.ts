import { createSessionManager, SessionUnreachableError } from "./session-manager";

const managerWith = (resolveCurrent: jest.Mock, clear = jest.fn()) =>
  createSessionManager({
    clearAccountCache: jest.fn(),
    credentialStore: {
      clear,
      load: jest.fn().mockResolvedValue("stored-credential"),
      save: jest.fn(),
    },
    resolveCurrent,
    restoreTimeoutMs: 50,
    revokeCurrent: jest.fn(),
  });

// Audit rows 35–36: a launch whose saved session cannot be checked fails as
// unreachable, in bounded time, and keeps the credential for «Reintentar».
describe("restoring a session the server cannot answer", () => {
  it("gives up after the limit when the server never answers", async () => {
    const clear = jest.fn();
    const manager = managerWith(
      jest.fn(() => new Promise(() => undefined)),
      clear,
    );

    await expect(manager.restore()).rejects.toBeInstanceOf(SessionUnreachableError);
    expect(clear).not.toHaveBeenCalled();
  });

  it("says unreachable, not signed out, when there is no server", async () => {
    const clear = jest.fn();
    const manager = managerWith(
      jest.fn().mockRejectedValue(new TypeError("Network request failed")),
      clear,
    );

    await expect(manager.restore()).rejects.toBeInstanceOf(SessionUnreachableError);
    expect(clear).not.toHaveBeenCalled();
  });

  it("still signs out a credential the server refused", async () => {
    const clear = jest.fn();
    const manager = managerWith(jest.fn().mockResolvedValue(null), clear);

    await expect(manager.restore()).resolves.toBeNull();
    expect(clear).toHaveBeenCalledTimes(1);
  });

  // Review of #437: a server that answers with an error is not «can't connect».
  it("lets a server error through as it is", async () => {
    const failure = new Error("Current Authentication Session failed with 500");
    const manager = managerWith(jest.fn().mockRejectedValue(failure));

    await expect(manager.restore()).rejects.toBe(failure);
  });
});
