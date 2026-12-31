import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import {
  boliviaCivilDate,
  civilDateRange,
  clearMobileQueryCache,
  upcomingCivilDates,
} from "@pilates/mobile-core";
import { AppState, type AppStateStatus } from "react-native";
import { act } from "react";

import App from "../../App";
import { assistant, session } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";
import { administrator, coordinator } from "./class-roster-fixtures";
import { evaluationPage, evaluationRoutes, sofiaEvaluation } from "./evaluation-fixtures";

jest.setTimeout(20_000);

// The board's day: Friday 27 November, at 08:00 in La Paz.
const friday = new Date("2026-11-27T12:00:00.000Z");
const today = "2026-11-27";
const otherDay = "2026-12-15";
const profiles = { administrator, assistant, coordinator };

// V13-9: Horario stopped at seven days, short of the last day a Client can
// book and of every evaluation past the week.
describe("Horario's other dates", () => {
  const listeners = new Set<(state: AppStateStatus) => void>();

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask", "setImmediate"] });
    jest.setSystemTime(friday);
    listeners.clear();
    jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {
      const heard = listener as (state: AppStateStatus) => void;
      listeners.add(heard);
      return { remove: () => void listeners.delete(heard) } as ReturnType<
        typeof AppState.addEventListener
      >;
    });
  });
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  async function openSchedule(role: keyof typeof profiles, bookingWindowDays: number) {
    const answer = routeFetcher(
      evaluationRoutes(profiles[role], [], {
        "/api/v1/studio-rules": () => jsonResponse({ ...studioRules, bookingWindowDays }),
      }),
    );
    // Each day answers with its own class and evaluation.
    const fetcher = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      const from = new URL(path, "http://studio").searchParams.get("from");
      const day = from === null ? null : boliviaCivilDate(new Date(from));
      if (day !== null && path.startsWith("/api/v1/sessions?")) {
        const at = { startsAt: `${day}T22:00:00.000Z`, endsAt: `${day}T22:50:00.000Z` };
        return jsonResponse([{ ...session, id: day, ...at }]);
      }
      if (day !== null && path.startsWith("/api/v1/administrator/evaluations?")) {
        const at = { startsAt: `${day}T20:00:00.000Z`, endsAt: `${day}T20:45:00.000Z` };
        return evaluationPage([{ ...sofiaEvaluation, ...at }]);
      }
      return answer(input, init);
    });
    const screen = await render(
      <App runtime={createStaffRuntime(fetcher as typeof globalThis.fetch, role)} />,
    );
    await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
    await screen.findByTestId(`schedule-session-${today}`);
    return { fetcher, screen };
  }

  type Opened = Awaited<ReturnType<typeof openSchedule>>["screen"];

  const stripOf = (screen: Opened) =>
    within(screen.getByTestId("schedule-day-strip"))
      .getAllByRole("button")
      .map((button) => button.props.testID);
  const tab = (screen: Opened, name: string) => fireEvent.press(screen.getByRole("tab", { name }));
  const other = (screen: Opened) => screen.findByTestId("schedule-day-other");
  const sheetDays = (screen: Opened) =>
    within(screen.getByTestId("other-date-sheet"))
      .getAllByRole("button")
      .map((button) => String(button.props.testID))
      .filter((id) => id.startsWith("schedule-other-"))
      .map((id) => id.replace("schedule-other-", ""));

  async function choose(screen: Opened, date: string) {
    await fireEvent.press(await other(screen));
    await fireEvent.press(await screen.findByTestId(`schedule-other-${date}`));
  }

  it.each(["assistant", "coordinator", "administrator"] as const)(
    "reaches the last day the studio rule lets a Client book, for the %s",
    async (role) => {
      const { screen } = await openSchedule(role, 8);

      const otra = await other(screen);
      expect(within(otra).getByText("Otra")).toBeOnTheScreen();
      expect(stripOf(screen)).toEqual([
        ...upcomingCivilDates(today, 6).map((date) => `schedule-day-${date}`),
        "schedule-day-other",
      ]);

      await fireEvent.press(otra);
      expect(await screen.findByText("Elige otra fecha")).toBeOnTheScreen();
      expect(sheetDays(screen)).toEqual(["2026-12-03", "2026-12-04"]);

      await fireEvent.press(screen.getByTestId("schedule-other-2026-12-04"));
      expect(await screen.findByTestId("schedule-session-2026-12-04")).toBeOnTheScreen();
      expect(screen.getByText("Viernes 4 de diciembre · 1 clase")).toBeOnTheScreen();
      expect(screen.queryByText("Elige otra fecha")).toBeNull();
      const chosen = await other(screen);
      expect(within(chosen).getByText("4")).toBeOnTheScreen();
      expect(chosen).toHaveProp("accessibilityState", { selected: true });
    },
  );

  it.each([1, 7])("keeps the seven days and no «Otra» with a rule of %i", async (days) => {
    const { screen } = await openSchedule("coordinator", days);

    await waitFor(() => expect(stripOf(screen)).toHaveLength(7));
    expect(screen.queryByTestId("schedule-day-other")).toBeNull();
  });

  it("reaches the evaluations of today plus thirty days, whatever the rule", async () => {
    const { fetcher, screen } = await openSchedule("coordinator", 7);
    await tab(screen, "Evaluaciones");
    expect(await screen.findByText("1 evaluación hoy")).toBeOnTheScreen();

    await fireEvent.press(await other(screen));
    const days = sheetDays(screen);
    expect(days[0]).toBe("2026-12-03");
    expect(days.at(-1)).toBe("2026-12-27");

    await fireEvent.press(screen.getByTestId(`schedule-other-${otherDay}`));
    expect(await screen.findByText("Martes 15 de diciembre · 1 evaluación")).toBeOnTheScreen();
    expect(within(await other(screen)).getByText("15")).toBeOnTheScreen();
    expect(
      fetcher.mock.calls.some(
        ([path]) =>
          String(path).startsWith("/api/v1/administrator/evaluations?") &&
          String(path).includes(`from=${encodeURIComponent(civilDateRange(otherDay).from)}`),
      ),
    ).toBe(true);
  });

  it("goes back to today on the side that does not reach the chosen day", async () => {
    const { screen } = await openSchedule("administrator", 8);
    await tab(screen, "Evaluaciones");
    await choose(screen, otherDay);
    await screen.findByText("Martes 15 de diciembre · 1 evaluación");

    await tab(screen, "Clases");
    expect(await screen.findByText("1 clase hoy")).toBeOnTheScreen();
    expect(screen.getByTestId(`schedule-day-${today}`)).toHaveProp("accessibilityState", {
      selected: true,
    });
    await tab(screen, "Evaluaciones");
    expect(await screen.findByText("1 evaluación hoy")).toBeOnTheScreen();
  });

  it("keeps the chosen day on both sides while both reach it", async () => {
    const { screen } = await openSchedule("administrator", 8);
    await choose(screen, "2026-12-04");
    await screen.findByTestId("schedule-session-2026-12-04");

    await tab(screen, "Evaluaciones");
    expect(await screen.findByText("Viernes 4 de diciembre · 1 evaluación")).toBeOnTheScreen();
    await tab(screen, "Clases");
    expect(await screen.findByText("Viernes 4 de diciembre · 1 clase")).toBeOnTheScreen();
  });

  it("keeps the chosen day and moves the others when the app comes back tomorrow", async () => {
    const { screen } = await openSchedule("coordinator", 8);
    await choose(screen, "2026-12-04");
    await screen.findByTestId("schedule-session-2026-12-04");

    const change = (state: AppStateStatus) =>
      act(async () => [...listeners].forEach((listener) => listener(state)));
    await change("background");
    jest.setSystemTime(new Date("2026-11-28T12:00:00.000Z"));
    await change("active");
    await act(async () => {
      await jest.advanceTimersByTimeAsync(3_000);
    });

    expect(
      within(screen.getByTestId("schedule-day-2026-11-28")).getByText("Hoy"),
    ).toBeOnTheScreen();
    expect(within(await other(screen)).getByText("4")).toBeOnTheScreen();
    await fireEvent.press(await other(screen));
    expect(sheetDays(screen)).toEqual(["2026-12-04", "2026-12-05"]);
  });
});
