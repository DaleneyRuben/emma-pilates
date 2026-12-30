import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { createExpoPushPlatform } from "./expo-push-platform";
import { createPushRegistrar } from "./push-registration";

jest.mock("expo-notifications", () => ({
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  getExpoPushTokenAsync: jest.fn(async () => ({ data: "ExponentPushToken[valeria]" })),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  setNotificationHandler: jest.fn(),
}));
jest.mock("expo-secure-store", () => ({ getItemAsync: jest.fn(), setItemAsync: jest.fn() }));

const allowed = { canAskAgain: true, granted: true };
// Android 13+ answers this both before anyone was asked and after a refusal
// or the switch in Settings.
const canStillAsk = { canAskAgain: true, granted: false };
const off = { canAskAgain: false, granted: false };

describe("a phone whose notifications were refused or switched off", () => {
  const kept = new Map<string, string>();
  const systemAnswers = (answer: object) =>
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue(answer as never);
  const systemAsks = (answer: object) => {
    jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValue(answer as never);
    systemAnswers(answer);
  };
  /** The app opened again: nothing stays but what the phone kept. */
  const launch = async () => {
    const calls: string[] = [];
    const platform = createExpoPushPlatform();
    const register = createPushRegistrar({
      fetcher: jest.fn(async (input) => {
        calls.push(String(input).endsWith("/deactivate") ? "deactivated" : "registered");
        return new Response(null, { status: 204 });
      }) as typeof globalThis.fetch,
      installationId: async () => "installation-1",
      platform,
    });
    await register();
    return { calls, platform, register };
  };

  beforeEach(() => {
    kept.clear();
    jest.replaceProperty(Platform, "OS", "android");
    jest.mocked(SecureStore.getItemAsync).mockImplementation(async (key) => kept.get(key) ?? null);
    jest.mocked(SecureStore.setItemAsync).mockImplementation(async (key, value) => {
      kept.set(key, value);
    });
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ["Android 13 and later", canStillAsk],
    ["an older Android", off],
  ])("tells the server when they were switched off in Settings on %s", async (_, answer) => {
    systemAnswers(allowed);
    expect((await launch()).calls).toEqual(["registered"]);

    systemAnswers(answer);
    const { calls, platform } = await launch();

    expect(calls).toEqual(["deactivated"]);
    await expect(platform.getPermissionStatus()).resolves.toBe("denied");
  });

  it("tells the server when the person refused them once", async () => {
    systemAnswers(canStillAsk);
    const { calls, platform, register } = await launch();
    systemAsks(canStillAsk);

    await expect(platform.requestPermission()).resolves.toBe("denied");
    await register();

    expect(calls).toEqual(["deactivated"]);
    expect((await launch()).calls).toEqual(["deactivated"]);
  });

  it("registers again once they are switched back on", async () => {
    systemAnswers(allowed);
    await launch();
    systemAnswers(canStillAsk);
    await launch();
    systemAnswers(allowed);

    expect((await launch()).calls).toEqual(["registered"]);
  });

  it.each(["android", "ios"] as const)("says nothing of a phone never asked on %s", async (os) => {
    jest.replaceProperty(Platform, "OS", os);
    systemAnswers(canStillAsk);
    const { calls, platform } = await launch();

    expect(calls).toEqual([]);
    await expect(platform.getPermissionStatus()).resolves.toBe("undetermined");
  });

  it("may ask again on an iPhone whose data came from another one", async () => {
    jest.replaceProperty(Platform, "OS", "ios");
    systemAnswers(allowed);
    await launch();
    systemAnswers(canStillAsk);

    await expect((await launch()).platform.getPermissionStatus()).resolves.toBe("undetermined");
  });

  it("answers what the system says when the phone cannot read its own note", async () => {
    systemAnswers(canStillAsk);
    jest.mocked(SecureStore.getItemAsync).mockRejectedValue(new Error("keystore"));

    await expect((await launch()).platform.getPermissionStatus()).resolves.toBe("undetermined");
  });
});
