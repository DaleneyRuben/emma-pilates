import { onlineManager } from "@tanstack/react-query";

import { AuthenticationApiError } from "./authentication-api";
import { createEmailRequestLog } from "./email-request-log";

const minute = 60_000;
const hour = 60 * minute;

function createStorage() {
  const items = new Map<string, string>();
  return {
    items,
    deleteItemAsync: jest.fn(async (key: string) => {
      items.delete(key);
    }),
    getItemAsync: jest.fn(async (key: string) => items.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      items.set(key, value);
    }),
  };
}

const accepted = async () => "accepted";
const failsWith = (error: unknown) => async () => {
  throw error;
};

// V03-24 (ADR-0029): the server keeps quiet about an address's email limits,
// so the phone counts what it asked for, the same for every address.
describe("the emails this phone asked for", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: Date.UTC(2026, 10, 27, 15) });
  });
  afterEach(() => {
    onlineManager.setOnline(true);
    jest.useRealTimers();
  });

  const later = (milliseconds: number) => jest.setSystemTime(Date.now() + milliseconds);

  it("waits a minute from an accepted request, by the clock", async () => {
    const log = createEmailRequestLog();
    expect(log.wait("ana@example.com")).toBeNull();
    await expect(log.send("ana@example.com", accepted)).resolves.toBe("accepted");

    expect(log.wait("ana@example.com")).toEqual({ limit: "minute", seconds: 60 });
    later(20_000);
    expect(log.wait("ana@example.com")).toEqual({ limit: "minute", seconds: 40 });
    later(40_000);
    expect(log.wait("ana@example.com")).toBeNull();
  });

  it("holds the address however it was typed, and no other one", async () => {
    const log = createEmailRequestLog();
    await log.send(" Ana@Example.com ", accepted);

    expect(log.wait("ana@example.com")).not.toBeNull();
    expect(log.wait("ana.m@example.com")).toBeNull();
  });

  it("waits for the oldest of five requests to leave the rolling hour", async () => {
    const log = createEmailRequestLog();
    for (let sent = 0; sent < 5; sent += 1) {
      await log.send("ana@example.com", accepted);
      later(2 * minute);
    }

    // The first one was 10 minutes ago.
    expect(log.wait("ana@example.com")).toEqual({ limit: "longer", seconds: 50 * 60 });
    later(50 * minute);
    expect(log.wait("ana@example.com")).toBeNull();
  });

  it("waits for the oldest of ten requests to leave the rolling day", async () => {
    const log = createEmailRequestLog();
    for (let sent = 0; sent < 10; sent += 1) {
      await log.send("ana@example.com", accepted);
      later(hour);
    }

    expect(log.wait("ana@example.com")).toEqual({ limit: "longer", seconds: 14 * 60 * 60 });
  });

  it("does not count a request the server refused or never got", async () => {
    const log = createEmailRequestLog();
    const refusals = [
      new AuthenticationApiError("limited", 429, "authentication_email_throttled", 30),
      new AuthenticationApiError("busy", 429, "password_checks_busy", 5),
      new AuthenticationApiError("unknown code", 422, "referral_code_invalid", 0),
      new AuthenticationApiError("failed", 500, null, 0),
      new Error('fetch failed: Unable to resolve host "api.example.com"'),
      new Error("fetch failed: Failed to connect to api.example.com/10.0.0.1:443"),
      new Error("fetch failed: Could not connect to the server."),
      new Error("fetch failed: The Internet connection appears to be offline."),
    ];
    for (const error of refusals) {
      await expect(log.send("ana@example.com", failsWith(error))).rejects.toBe(error);
      expect(log.wait("ana@example.com")).toBeNull();
    }

    onlineManager.setOnline(false);
    await log
      .send("ana@example.com", failsWith(new TypeError("Network request failed")))
      .catch(() => undefined);
    expect(log.wait("ana@example.com")).toBeNull();
  });

  it("counts a request whose answer was lost: it may have been done", async () => {
    for (const error of [
      new Error("fetch failed: The network connection was lost."),
      new Error("fetch failed: timeout"),
      new AuthenticationApiError("gateway", 504, null, 0),
    ]) {
      const log = createEmailRequestLog();
      await expect(log.send("ana@example.com", failsWith(error))).rejects.toBe(error);
      expect(log.wait("ana@example.com")).toEqual({ limit: "minute", seconds: 60 });
    }
  });

  it("remembers across launches for a day and forgets older requests", async () => {
    const storage = createStorage();
    const first = createEmailRequestLog(storage, "client");
    await first.load();
    await first.send("ana@example.com", accepted);
    expect([...storage.items.keys()]).toEqual(["client.email-requests"]);

    later(10_000);
    const second = createEmailRequestLog(storage, "client");
    await second.load();
    expect(second.wait("ana@example.com")).toEqual({ limit: "minute", seconds: 50 });

    later(25 * hour);
    await second.send("otra@example.com", accepted);
    expect(storage.items.get("client.email-requests")).not.toContain("ana@example.com");
  });

  it("forgets an address a day later on the next launch, with no other request", async () => {
    const storage = createStorage();
    const key = "client.email-requests";
    const launch = () => createEmailRequestLog(storage, "client").load();
    storage.items.set(
      key,
      JSON.stringify({
        "ana@example.com": [Date.now() - 25 * hour, Date.now() - hour],
        "otra@example.com": [Date.now() - 25 * hour],
      }),
    );

    await launch();
    expect(JSON.parse(storage.items.get(key) ?? "")).toEqual({
      "ana@example.com": [Date.now() - hour],
    });
    // Nothing to forget: nothing is written again.
    await launch();
    expect(storage.setItemAsync).toHaveBeenCalledTimes(1);

    later(24 * hour);
    await launch();
    expect(storage.items.has(key)).toBe(false);
  });

  it("keeps what was stored when a request is answered before the reading ends", async () => {
    const storage = createStorage();
    storage.items.set(
      "client.email-requests",
      JSON.stringify({ "ana@example.com": [Date.now() - 10_000] }),
    );
    const log = createEmailRequestLog(storage, "client");
    const reading = log.load();
    await log.send("otra@example.com", accepted);
    await reading;

    expect(log.wait("ana@example.com")).toEqual({ limit: "minute", seconds: 50 });
    const stored = JSON.parse(storage.items.get("client.email-requests") ?? "{}");
    expect(Object.keys(stored).sort()).toEqual(["ana@example.com", "otra@example.com"]);
  });

  it("never fails a request over a storage that fails or holds something else", async () => {
    const storage = createStorage();
    storage.getItemAsync.mockRejectedValue(new Error("keychain locked"));
    storage.setItemAsync.mockRejectedValue(new Error("keychain locked"));
    storage.deleteItemAsync.mockRejectedValue(new Error("keychain locked"));
    const log = createEmailRequestLog(storage, "client");
    await log.load();
    await expect(log.send("ana@example.com", accepted)).resolves.toBe("accepted");
    expect(log.wait("ana@example.com")).not.toBeNull();

    for (const value of ["nonsense", "[]", "null", '{"ana@example.com":"now"}']) {
      const broken = createStorage();
      broken.items.set("client.email-requests", value);
      const other = createEmailRequestLog(broken, "client");
      await other.load();
      expect(other.wait("ana@example.com")).toBeNull();
    }
  });

  it("ignores a request from the future, left by a clock set back", async () => {
    const log = createEmailRequestLog();
    await log.send("ana@example.com", accepted);
    later(-3 * hour);
    expect(log.wait("ana@example.com")).toBeNull();
  });
});
