import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  clearPersistedAccountCache,
  getPersistedCacheKey,
  keepsPersistableAnswer,
  restoreFreshAnswers,
  shouldPersistQuery,
} from "./persistence";

describe("mobile query persistence", () => {
  it("isolates persisted cache data by account", () => {
    expect(getPersistedCacheKey("account-1")).toBe("pilates-query:account-1");
  });

  it("persists only the approved read-only query projections", () => {
    expect(shouldPersistQuery(["/api/v1/sessions", { branchId: "b" }])).toBe(true);
    expect(shouldPersistQuery(["/api/v1/trainer/sessions", { on: "d" }])).toBe(true);
    expect(shouldPersistQuery(["/api/v1/bookings"])).toBe(true);
    expect(shouldPersistQuery(["/api/v1/clients/current/subscription"])).toBe(true);
    expect(shouldPersistQuery(["/api/v1/clients/current"])).toBe(true);
    // Audit 5-03: without the branches the saved schedule had nowhere to show.
    expect(shouldPersistQuery(["/api/v1/branches"])).toBe(true);
    expect(shouldPersistQuery(["/api/v1/sessions/session-1"])).toBe(false);
    expect(shouldPersistQuery(["/api/v1/notifications", { limit: 50 }])).toBe(false);
    expect(shouldPersistQuery(["/api/v1/payments"])).toBe(false);
    expect(shouldPersistQuery(["/api/v1/clients/current/photo"])).toBe(false);
  });

  it("clears only the signed-out Account cache", async () => {
    await AsyncStorage.setItem(getPersistedCacheKey("account-1"), "cached");
    await AsyncStorage.setItem(getPersistedCacheKey("account-2"), "other");

    await clearPersistedAccountCache("account-1");

    await expect(AsyncStorage.getItem(getPersistedCacheKey("account-1"))).resolves.toBeNull();
    await expect(AsyncStorage.getItem(getPersistedCacheKey("account-2"))).resolves.toBe("other");
  });
});

// Audit 1.7.0, cause A: a read that keeps failing must not renew an old answer.
describe("keepsPersistableAnswer", () => {
  const hour = 60 * 60 * 1_000;
  it.each([
    [23, true],
    [25, false],
  ])("keeps an answer %i hours old: %p", (hours, kept) => {
    expect(
      keepsPersistableAnswer({
        queryKey: ["/api/v1/bookings"],
        state: { data: {}, dataUpdatedAt: Date.now() - hours * hour, status: "error" },
      }),
    ).toBe(kept);
  });
});

// Saved at 23 h old, opened at 46: the save itself is still under a day old.
it("drops on opening an answer that passed its day while the app was closed", () => {
  const hour = 60 * 60 * 1_000;
  const query = (hours: number) => ({
    queryKey: [`${hours}`],
    state: { data: {}, dataUpdatedAt: Date.now() - hours * hour },
  });
  const saved = JSON.stringify({
    buster: "2",
    clientState: { mutations: [], queries: [query(46), query(23)] },
    timestamp: Date.now() - 23 * hour,
  });

  expect(restoreFreshAnswers(saved).clientState.queries.map(({ queryKey }) => queryKey)).toEqual([
    ["23"],
  ]);
});
