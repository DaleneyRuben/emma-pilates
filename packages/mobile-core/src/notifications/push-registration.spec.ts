import { answerTimeoutMs } from "../api/answered-in-time";
import {
  createPushRegistrar,
  releasePushRegistration,
  syncPushRegistration,
} from "./push-registration";
import type { PushPlatform } from "./push-platform";

const installationId = "3f0d4c1e-7c1b-4a8e-9a55-5d7c3b2a1f00";

function platform(overrides: Partial<PushPlatform> = {}): PushPlatform {
  return {
    os: "android",
    getPermissionStatus: jest.fn().mockResolvedValue("granted"),
    requestPermission: jest.fn(),
    prepareChannels: jest.fn().mockResolvedValue(undefined),
    getPushToken: jest.fn().mockResolvedValue("ExponentPushToken[abc]"),
    onPushTokenChange: jest.fn(),
    onNotificationReceived: jest.fn(),
    onNotificationTap: jest.fn(),
    takeLaunchTap: jest.fn(),
    setBadgeCount: jest.fn(),
    openSettings: jest.fn(),
    ...overrides,
  };
}

const respond = (status: number) => jest.fn().mockResolvedValue(new Response(null, { status }));

describe("syncPushRegistration", () => {
  it("registers the installation's token once permission is granted", async () => {
    const fetcher = respond(204);
    const device = platform();

    await expect(
      syncPushRegistration({
        fetcher,
        installationId: async () => installationId,
        platform: device,
      }),
    ).resolves.toBe("registered");

    expect(device.prepareChannels).toHaveBeenCalled();
    const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/notifications/devices/current");
    expect(init.method).toBe("PUT");
    expect(JSON.parse(init.body as string)).toEqual({
      installationId,
      expoPushToken: "ExponentPushToken[abc]",
      platform: "android",
    });
  });

  it("deactivates the installation once permission is denied", async () => {
    const fetcher = respond(204);

    await expect(
      syncPushRegistration({
        fetcher,
        installationId: async () => installationId,
        platform: platform({ getPermissionStatus: jest.fn().mockResolvedValue("denied") }),
      }),
    ).resolves.toBe("deactivated");

    const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/notifications/devices/current/deactivate");
    expect(JSON.parse(init.body as string)).toEqual({ installationId });
  });

  it("does nothing until the person has been asked", async () => {
    const fetcher = respond(204);

    await expect(
      syncPushRegistration({
        fetcher,
        installationId: async () => installationId,
        platform: platform({ getPermissionStatus: jest.fn().mockResolvedValue("undetermined") }),
      }),
    ).resolves.toBe("undetermined");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("reports a failure when no token can be had, as on a Simulator without APNs", async () => {
    const fetcher = respond(204);

    await expect(
      syncPushRegistration({
        fetcher,
        installationId: async () => installationId,
        platform: platform({ getPushToken: jest.fn().mockRejectedValue(new Error("no aps")) }),
      }),
    ).resolves.toBe("failed");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("reports a failure when the API refuses the registration", async () => {
    await expect(
      syncPushRegistration({
        fetcher: respond(503),
        installationId: async () => installationId,
        platform: platform(),
      }),
    ).resolves.toBe("failed");
  });
});

describe("releasePushRegistration", () => {
  it("deactivates this installation as signed out", async () => {
    const fetcher = respond(204);

    await releasePushRegistration({ fetcher, installationId: async () => installationId });

    const [url, init] = fetcher.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/v1/notifications/devices/current/deactivate");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({ installationId, reason: "logout" });
  });
});

describe("createPushRegistrar", () => {
  const registrar = (fetcher: jest.Mock, device: PushPlatform, now?: () => number) =>
    createPushRegistrar({
      fetcher,
      installationId: async () => installationId,
      now,
      platform: device,
    });

  it("tells the server again after a day", async () => {
    let at = 0;
    const fetcher = respond(204);
    const register = registrar(fetcher, platform(), () => at);
    await register();
    at = 23 * 60 * 60 * 1000;
    await register();
    expect(fetcher).toHaveBeenCalledTimes(1);

    at = 24 * 60 * 60 * 1000;
    await register();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("registers again when the sign-out that released the phone failed", async () => {
    const fetcher = respond(204);
    const register = registrar(fetcher, platform());
    await register();
    await releasePushRegistration({ fetcher, installationId: async () => installationId });
    await register();

    expect(fetcher.mock.calls.map(([, init]) => (init as RequestInit).method)).toEqual([
      "PUT",
      "POST",
      "PUT",
    ]);
  });

  it("sends the answer she gave while an earlier check was running", async () => {
    const fetcher = respond(204);
    let answer: (status: "undetermined") => void = () => undefined;
    const getPermissionStatus = jest
      .fn()
      .mockReturnValueOnce(
        new Promise((resolve) => {
          answer = resolve;
        }),
      )
      .mockResolvedValue("granted");
    const register = registrar(fetcher, platform({ getPermissionStatus }));

    const first = register();
    const afterHerYes = register();
    answer("undetermined");
    await Promise.all([first, afterHerYes]);

    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("sends nothing again after a refusal the server took, and says so when it did not", async () => {
    const fetcher = respond(500);
    const register = registrar(
      fetcher,
      platform({ getPermissionStatus: jest.fn().mockResolvedValue("denied") }),
    );
    await register();
    fetcher.mockResolvedValue(new Response(null, { status: 204 }));
    await register();
    await register();

    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("tries again after a server that never answered", async () => {
    jest.useFakeTimers();
    try {
      const fetcher = jest.fn(() => new Promise(() => undefined));
      const register = registrar(fetcher, platform());
      const first = register();
      await jest.advanceTimersByTimeAsync(answerTimeoutMs);
      await first;

      void register();
      await jest.advanceTimersByTimeAsync(0);
      expect(fetcher).toHaveBeenCalledTimes(2);
    } finally {
      jest.useRealTimers();
    }
  });
});
