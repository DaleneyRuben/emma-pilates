import { createSessionApi } from "./session-api";

describe("createSessionApi", () => {
  it("creates a mobile Authentication Session through the generated client", async () => {
    const fetchMock = jest.fn().mockResolvedValue(
      new Response(JSON.stringify({ credential: "new-credential" }), {
        status: 201,
      }),
    );
    const api = createSessionApi({
      baseUrl: "https://api.example.com/api/v1",
      fetch: fetchMock,
    });

    await expect(
      api.login({
        clientIdentifier: "installation-1",
        email: "ana@example.com",
        password: "local-password",
      }),
    ).resolves.toEqual({
      credential: "new-credential",
      status: "created",
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/api/v1/authentication-sessions",
      expect.objectContaining({
        body: JSON.stringify({
          email: "ana@example.com",
          password: "local-password",
        }),
        method: "POST",
      }),
    );
    expect((fetchMock.mock.calls[0][1]?.headers as Headers).get("x-client-identifier")).toBe(
      "installation-1",
    );
  });

  it("returns a neutral rejection for incorrect Login credentials", async () => {
    const api = createSessionApi({
      baseUrl: "https://api.example.com/api/v1",
      fetch: jest.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            code: "authentication_failed",
            status: 401,
          }),
          { status: 401 },
        ),
      ),
    });

    await expect(
      api.login({
        clientIdentifier: "installation-1",
        email: "ana@example.com",
        password: "incorrect",
      }),
    ).resolves.toEqual({ status: "rejected" });
  });

  it("uses the server retry time for a throttled Login", async () => {
    const api = createSessionApi({
      baseUrl: "https://api.example.com/api/v1",
      fetch: jest.fn().mockResolvedValue(
        new Response(JSON.stringify({ code: "login_throttled", status: 429 }), {
          headers: { "Retry-After": "30" },
          status: 429,
        }),
      ),
    });

    await expect(
      api.login({
        clientIdentifier: "installation-1",
        email: "ana@example.com",
        password: "incorrect",
      }),
    ).resolves.toEqual({
      retryAfterSeconds: 30,
      status: "throttled",
    });
  });

  // ADR-0120: the server has too many passwords to check at once, so the wait
  // says nothing about this person's own attempts.
  it("tells a full password line from too many attempts", async () => {
    const api = createSessionApi({
      baseUrl: "https://api.example.com/api/v1",
      fetch: jest.fn().mockResolvedValue(
        new Response(JSON.stringify({ code: "password_checks_busy", status: 429 }), {
          headers: { "Retry-After": "5" },
          status: 429,
        }),
      ),
    });

    await expect(
      api.login({
        clientIdentifier: "installation-1",
        email: "ana@example.com",
        password: "correct",
      }),
    ).resolves.toEqual({ busy: true, retryAfterSeconds: 5, status: "throttled" });
  });

  it("resolves the current Account through the generated API client", async () => {
    const fetchMock = jest.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          accountId: "account-1",
          identity: { kind: "client", clientId: "client-1" },
        }),
        { status: 200 },
      ),
    );
    const api = createSessionApi({
      baseUrl: "https://api.example.com/api/v1",
      fetch: fetchMock,
    });

    await expect(api.resolveCurrent("credential")).resolves.toEqual({
      accountId: "account-1",
      identity: { kind: "client", clientId: "client-1" },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/api/v1/authentication-sessions/current",
      expect.objectContaining({ method: "GET" }),
    );
    expect((fetchMock.mock.calls[0][1]?.headers as Headers).get("Authorization")).toBe(
      "Bearer credential",
    );
  });

  it("treats an unauthorized current-session response as a rejected credential", async () => {
    const api = createSessionApi({
      baseUrl: "https://api.example.com/api/v1",
      fetch: jest.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            status: 401,
            code: "authentication_required",
          }),
          { status: 401 },
        ),
      ),
    });

    await expect(api.resolveCurrent("rejected-credential")).resolves.toBeNull();
  });

  it("revokes the current Authentication Session through the generated API client", async () => {
    const fetchMock = jest.fn().mockResolvedValue(new Response(null, { status: 204 }));
    const api = createSessionApi({
      baseUrl: "https://api.example.com/api/v1",
      fetch: fetchMock,
    });

    await expect(api.revokeCurrent("credential")).resolves.toBeUndefined();
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.example.com/api/v1/authentication-sessions/current",
      expect.objectContaining({ method: "DELETE" }),
    );
  });
});
