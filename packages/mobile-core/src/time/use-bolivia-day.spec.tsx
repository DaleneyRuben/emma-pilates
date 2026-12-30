import { act, renderHook } from "@testing-library/react-native";
import { AppState, type AppStateStatus } from "react-native";

import { useBoliviaDay, useChosenDay } from "./use-bolivia-day";

describe("Bolivia's day on a screen left open", () => {
  let listener: (state: AppStateStatus) => void = () => undefined;

  beforeEach(() => {
    jest.useFakeTimers();
    // Monday 5 October 2026 at 21:00 in Bolivia.
    jest.setSystemTime(new Date("2026-10-06T01:00:00.000Z"));
    jest.spyOn(AppState, "addEventListener").mockImplementation((_, heard) => {
      listener = heard as typeof listener;
      return { remove: jest.fn() } as unknown as ReturnType<typeof AppState.addEventListener>;
    });
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  const open = () =>
    renderHook(() => {
      const today = useBoliviaDay();
      const [chosen, choose] = useChosenDay(today);
      return { choose, chosen, today };
    });
  const returnAt = async (instant: string) => {
    jest.setSystemTime(new Date(instant));
    await act(async () => listener("active"));
  };

  it("moves today and the chosen day along when the app comes back on another day", async () => {
    const { result } = await open();
    expect(result.current).toMatchObject({ chosen: "2026-10-05", today: "2026-10-05" });

    await returnAt("2026-10-06T11:00:00.000Z");

    expect(result.current).toMatchObject({ chosen: "2026-10-06", today: "2026-10-06" });
  });

  it("keeps a later day the person picked, until it is over", async () => {
    const { result } = await open();
    await act(async () => result.current.choose("2026-10-07"));

    await returnAt("2026-10-06T11:00:00.000Z");
    expect(result.current).toMatchObject({ chosen: "2026-10-07", today: "2026-10-06" });

    await returnAt("2026-10-08T11:00:00.000Z");
    expect(result.current).toMatchObject({ chosen: "2026-10-08", today: "2026-10-08" });
  });

  it("changes nothing when it comes back the same day", async () => {
    const { result } = await open();
    await returnAt("2026-10-06T03:59:00.000Z");

    expect(result.current).toMatchObject({ chosen: "2026-10-05", today: "2026-10-05" });
  });
});
