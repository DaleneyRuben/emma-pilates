import { act, cleanup, fireEvent, render, screen } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { AppState, type AppStateStatus } from "react-native";

import App from "../../App";
import { assistant, session } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { classRosterRoutes } from "./class-roster-fixtures";

jest.setTimeout(20_000);

const monday = "2026-10-19";
const tuesday = "2026-10-20";
const mondayNight = new Date("2026-10-20T01:00:00.000Z");
const tuesdayMorning = new Date("2026-10-20T11:00:00.000Z");
const mondayClass = { startsAt: "2026-10-19T22:00:00.000Z", endsAt: "2026-10-19T22:50:00.000Z" };
const tuesdayClass = { startsAt: "2026-10-20T12:00:00.000Z", endsAt: "2026-10-20T12:50:00.000Z" };

// The phone keeps the app open overnight: a screen that opens on today cannot
// stay on the day before, whose classes nobody has to give.
describe("the screens of the day when the app comes back on another day", () => {
  const listeners = new Set<(state: AppStateStatus) => void>();

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask", "setImmediate"] });
    jest.setSystemTime(mondayNight);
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

  const returnOnTuesday = async () => {
    const change = (state: AppStateStatus) =>
      act(async () => [...listeners].forEach((listener) => listener(state)));
    await change("background");
    jest.setSystemTime(tuesdayMorning);
    await change("active");
    await act(async () => {
      await jest.advanceTimersByTimeAsync(3_000);
    });
  };

  const openAgenda = async () => {
    const given = (sessionId: string, classTypeName: string, when: typeof mondayClass) => ({
      sessionId,
      classTypeName,
      bookedCount: 3,
      branchName: "Achumani",
      capacity: 8,
      ...when,
    });
    const day = (date: string) =>
      `/api/v1/trainer/sessions?on=${date}&includeCancelled=true` as const;
    await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            "/api/v1/trainer/sessions": () => jsonResponse([]),
            [day(monday)]: () => jsonResponse([given("mon", "Mat Pilates", mondayClass)]),
            [day(tuesday)]: () => jsonResponse([given("tue", "Reformer Pilates", tuesdayClass)]),
            "/api/v1/staff-members/current": () =>
              jsonResponse({
                id: "staff-1",
                name: "Daniela Rojas",
                email: "daniela@example.com",
                phone: null,
                role: "trainer",
                branches: [],
              }),
            "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
          }),
        )}
      />,
    );
    await screen.findByText(/Mat Pilates/);
  };

  const openReception = async () => {
    const fetcher = routeFetcher(classRosterRoutes(assistant));
    const answer = fetcher.getMockImplementation()!;
    fetcher.mockImplementation(async (input, init) => {
      const path = String(input);
      if (!path.startsWith("/api/v1/sessions?")) return answer(input, init);
      const day = new URL(path, "http://studio").searchParams.get("from")?.slice(0, 10);
      if (day === monday) return jsonResponse([{ ...session, id: "mon", ...mondayClass }]);
      return jsonResponse(day === tuesday ? [{ ...session, id: "tue", ...tuesdayClass }] : []);
    });
    await render(<App runtime={createStaffRuntime(fetcher, "assistant")} />);
    await screen.findByTestId("tab-schedule");
    return fetcher;
  };

  it("moves Mi agenda to the classes of the new day", async () => {
    await openAgenda();

    await returnOnTuesday();

    expect(screen.getByText(/Reformer Pilates/)).toBeOnTheScreen();
    expect(screen.getByText("Instructora · Martes 20 de octubre")).toBeOnTheScreen();
    expect(screen.queryByText(/Mat Pilates/)).toBeNull();
  });

  it("keeps the later day the trainer was looking at", async () => {
    await openAgenda();
    await fireEvent.press(screen.getByTestId("agenda-day-2026-10-22"));

    await returnOnTuesday();

    expect(screen.queryByText(/Reformer Pilates/)).toBeNull();
    await fireEvent.press(screen.getByTestId("agenda-today"));
    expect(await screen.findByText(/Reformer Pilates/)).toBeOnTheScreen();
  });

  it("moves Horario to the classes of the new day", async () => {
    await openReception();
    await fireEvent.press(screen.getByTestId("tab-schedule"));
    await screen.findByTestId("schedule-session-mon");

    await returnOnTuesday();

    expect(screen.getByTestId("schedule-session-tue")).toBeOnTheScreen();
    expect(screen.queryByTestId("schedule-session-mon")).toBeNull();
  });

  it("asks for the new day's classes on reception's «Hoy»", async () => {
    const fetcher = await openReception();
    const askedFor = (day: string) =>
      fetcher.mock.calls.some(([input]) => String(input).includes(`from=${day}`));
    expect(askedFor(monday)).toBe(true);
    expect(askedFor(tuesday)).toBe(false);

    await returnOnTuesday();

    expect(askedFor(tuesday)).toBe(true);
  });
});
