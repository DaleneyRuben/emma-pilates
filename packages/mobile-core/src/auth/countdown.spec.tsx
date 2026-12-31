import { act, renderHook } from "@testing-library/react-native";
import { AppState, type AppStateStatus } from "react-native";

import { formatCountdown, useCountdown } from "./countdown";

// V03-34 (ADR-0029): the server's wait is over by the clock, not by how long
// the app was in front; the system holds its timers while it is behind.
describe("useCountdown", () => {
  let foreground: (state: AppStateStatus) => void = () => undefined;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(AppState, "addEventListener").mockImplementation((_event, listener) => {
      foreground = listener;
      return { remove: jest.fn() } as never;
    });
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  const waiting = async (seconds: number) => {
    const hook = await renderHook(() => useCountdown());
    await act(async () => hook.result.current[1](seconds));
    return () => hook.result.current[0];
  };
  const pass = (milliseconds: number) =>
    act(async () => {
      jest.advanceTimersByTime(milliseconds);
    });
  const awayFor = async (milliseconds: number) => {
    jest.setSystemTime(Date.now() + milliseconds);
    await act(async () => foreground("active"));
  };

  it("counts down one second at a time while the app is open", async () => {
    const remaining = await waiting(3);
    expect(remaining()).toBe(3);
    await pass(1_000);
    expect(remaining()).toBe(2);
    await pass(2_000);
    expect(remaining()).toBe(0);
  });

  it("takes away the time spent in another app as soon as she is back", async () => {
    const remaining = await waiting(900);
    await awayFor(10 * 60_000);
    expect(remaining()).toBe(300);
  });

  it("is over when she comes back after the whole wait", async () => {
    const remaining = await waiting(900);
    await awayFor(16 * 60_000);
    expect(remaining()).toBe(0);
  });

  it("starts again from a new wait", async () => {
    const hook = await renderHook(() => useCountdown());
    await act(async () => hook.result.current[1](900));
    await awayFor(16 * 60_000);
    await act(async () => hook.result.current[1](30));
    expect(hook.result.current[0]).toBe(30);
    await pass(1_000);
    expect(hook.result.current[0]).toBe(29);
  });
});

// V03-24: an address's daily limit can hold for hours.
describe("formatCountdown", () => {
  it.each([
    [40, "0:40"],
    [896, "14:56"],
    [3_599, "59:59"],
    [3_600, "1:00:00"],
    [50_405, "14:00:05"],
  ])("writes %i seconds as %s", (seconds, text) => {
    expect(formatCountdown(seconds)).toBe(text);
  });
});
