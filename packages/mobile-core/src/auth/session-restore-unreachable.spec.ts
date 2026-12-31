import { createSessionApi } from "./session-api";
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

  it("lets any other failure through as it is", async () => {
    const failure = new Error("The keychain cannot be read");
    const manager = managerWith(jest.fn().mockRejectedValue(failure));

    await expect(manager.restore()).rejects.toBe(failure);
  });

  // Owner, 2026-12-22: on a phone fetch is Expo's, which rejects with a plain
  // Error, so the launch showed Login as if the session had ended.
  it.each([
    ["an iPhone", "Could not connect to the server."],
    ["an Android phone", "java.net.ConnectException: Failed to connect to /127.0.0.1:3170"],
  ])("says unreachable on %s with no server, and keeps the session", async (_phone, native) => {
    const clear = jest.fn();
    const { resolveCurrent } = createSessionApi({
      baseUrl: "https://api.example.test",
      fetch: jest
        .fn()
        .mockRejectedValue(
          new Error(
            `fetch failed: Call to function 'NativeRequest.start' has been rejected.\n→ Caused by: ${native}`,
          ),
        ),
    });
    const manager = managerWith(jest.fn(resolveCurrent), clear);

    await expect(manager.restore()).rejects.toBeInstanceOf(SessionUnreachableError);
    expect(clear).not.toHaveBeenCalled();
  });

  // Owner, 2026-12-31 (V03-33): a server that fails is not a sign-out either.
  it.each([
    ["500", () => new Response("{}", { status: 500 })],
    ["502 page", () => new Response("<html>Bad gateway</html>", { status: 502 })],
  ])(
    "says unreachable and keeps the session when the server answers with a %s",
    async (_answer, respond) => {
      const clear = jest.fn();
      const { resolveCurrent } = createSessionApi({
        baseUrl: "https://api.example.test",
        fetch: jest.fn(async () => respond()),
      });
      const failure: unknown = await managerWith(jest.fn(resolveCurrent), clear)
        .restore()
        .catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(SessionUnreachableError);
      expect(clear).not.toHaveBeenCalled();
    },
  );

  // Not the server failing: «Reintentar» would answer the same for ever.
  it("lets a refused request through as it is", async () => {
    const { resolveCurrent } = createSessionApi({
      baseUrl: "https://api.example.test",
      fetch: jest.fn(async () => new Response("{}", { status: 400 })),
    });
    const failure: unknown = await managerWith(jest.fn(resolveCurrent))
      .restore()
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(Error);
    expect(failure).not.toBeInstanceOf(SessionUnreachableError);
  });

  // Expo on Android ends an answer cut before its first byte as an empty 200.
  it("says unreachable when the connection drops before the answer's body", async () => {
    const clear = jest.fn();
    const { resolveCurrent } = createSessionApi({
      baseUrl: "https://api.example.test",
      fetch: jest.fn(async () => new Response("", { status: 200 })),
    });

    await expect(managerWith(jest.fn(resolveCurrent), clear).restore()).rejects.toBeInstanceOf(
      SessionUnreachableError,
    );
    expect(clear).not.toHaveBeenCalled();
  });
});
