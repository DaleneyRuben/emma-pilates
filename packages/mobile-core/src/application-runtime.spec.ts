import { createDefaultMobileRuntime } from "./application";

const principal = {
  accountId: "account-1",
  identity: { clientId: "client-1", kind: "client" },
};

// After a biometric unlock the API fetcher must send the session manager's
// active credential, whatever the plain store answers.
describe("createDefaultMobileRuntime", () => {
  it("sends the unlocked credential with every API request", async () => {
    const fetchMock = jest.fn(
      async () =>
        new Response(JSON.stringify(principal), {
          headers: { "Content-Type": "application/json" },
          status: 200,
        }),
    );
    jest.spyOn(globalThis, "fetch").mockImplementation(fetchMock);
    const runtime = createDefaultMobileRuntime({
      acceptedIdentityKind: "client",
      credentialStore: {
        clear: jest.fn(),
        hasLegacyBiometricSession: jest.fn().mockResolvedValue(true),
        load: jest.fn().mockResolvedValue(null),
        loadLegacyBiometricSession: jest.fn().mockResolvedValue("protected-credential"),
        save: jest.fn(),
      },
    });

    await runtime.sessionManager.unlockWithBiometrics();
    await runtime.apiFetcher?.("/api/v1/bookings");

    const [, init] = fetchMock.mock.calls.at(-1) as unknown as [string, RequestInit];
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer protected-credential");
  });

  // V03-24: signed in she never sees the forms that read it, and an address a
  // day old would stay on her phone.
  it("reads the kept email requests at launch, so the old ones are forgotten", () => {
    const emailRequestLog = {
      load: jest.fn(async () => undefined),
      send: jest.fn(),
      wait: jest.fn(),
    };
    createDefaultMobileRuntime({
      acceptedIdentityKind: "client",
      credentialStore: { clear: jest.fn(), load: jest.fn(), save: jest.fn() },
      emailRequestLog,
    });

    expect(emailRequestLog.load).toHaveBeenCalledTimes(1);
  });

  // Audit 1.7.0, common cause A: the wiring every screen's reads go through.
  it("fails a read the server answered with an error, and hands over a refused write", async () => {
    jest
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => new Response("{}", { status: 500 }));
    const runtime = createDefaultMobileRuntime({
      acceptedIdentityKind: "client",
      credentialStore: {
        clear: jest.fn(),
        load: jest.fn().mockResolvedValue("stored-credential"),
        save: jest.fn(),
      },
    });

    await expect(runtime.apiFetcher?.("/api/v1/bookings")).rejects.toMatchObject({ status: 500 });
    await expect(
      runtime.apiFetcher?.("/api/v1/bookings", { method: "POST" }),
    ).resolves.toMatchObject({ status: 500 });
  });

  it("deactivates this installation's push device, with the session's credential, before signing out", async () => {
    const fetchMock = jest.fn<Promise<Response>, [string, RequestInit?]>(
      async () => new Response(null, { status: 204 }),
    );
    jest.spyOn(globalThis, "fetch").mockImplementation(fetchMock as typeof fetch);
    const runtime = createDefaultMobileRuntime({
      acceptedIdentityKind: "client",
      credentialStore: {
        clear: jest.fn(),
        load: jest.fn().mockResolvedValue("stored-credential"),
        save: jest.fn(),
      },
    });

    await runtime.sessionManager.logout({ accountId: "account-1", role: "client" });

    const urls = fetchMock.mock.calls.map(([url]) => String(url));
    const release = urls.findIndex((url) =>
      url.endsWith("/notifications/devices/current/deactivate"),
    );
    expect(release).toBeGreaterThanOrEqual(0);
    expect(release).toBeLessThan(
      urls.findIndex((url) => url.endsWith("/authentication-sessions/current")),
    );
    const [, init] = fetchMock.mock.calls[release]!;
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer stored-credential");
    expect(JSON.parse(String(init?.body))).toMatchObject({ reason: "logout" });
  });
});
