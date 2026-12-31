import { act, cleanup, fireEvent, render, within } from "@testing-library/react-native";
import { boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { assistantRoutes, session } from "../assistant/assistant-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(30_000);

const minute = 60_000;
const at = (time: string) =>
  new Date(`${boliviaCivilDate(new Date())}T${time}:00.000-04:00`).getTime();
const classAt = (id: string, time: string) => ({
  ...session,
  id,
  startsAt: new Date(at(time)).toISOString(),
  endsAt: new Date(at(time) + 50 * minute).toISOString(),
});

// E-S01, E-H01: the main card is the next class, also with the screen left open past its start.
describe("the next class of the day, with the screen left open", () => {
  afterEach(async () => {
    jest.useRealTimers();
    await cleanup();
    clearMobileQueryCache();
  });

  it.each([
    ["Hoy", "tab-today", "today-session"],
    ["Horario", "tab-schedule", "schedule-session"],
  ])("moves on once the first one started (%s)", async (_name, tab, prefix) => {
    const sessions = [classAt("session-nine", "09:00"), classAt("session-eleven", "11:00")];
    jest.useFakeTimers({
      doNotFake: ["nextTick", "queueMicrotask", "setImmediate"],
      now: at("08:55"),
    });
    const fetcher = routeFetcher({
      ...assistantRoutes(),
      "/api/v1/sessions": () => jsonResponse(sessions),
      "/api/v1/staff/invoices?filter=pending": () => jsonResponse({ items: [] }),
      "/api/v1/cash-closes/today?branchId=branch-centro": () =>
        jsonResponse({
          branchId: "branch-centro",
          businessDate: boliviaCivilDate(new Date()),
          expectedCentavos: 0,
          cashPaymentCount: 0,
          close: null,
        }),
    });
    const screen = await render(<App runtime={createStaffRuntime(fetcher, "assistant")} />);
    await fireEvent.press(await screen.findByTestId(tab));
    await screen.findByTestId(`${prefix}-session-nine`);
    const lead = () => within(screen.getByTestId("next-class-hero"));
    expect(lead().getByTestId(`${prefix}-session-nine`)).toBeOnTheScreen();

    await act(async () => {
      await jest.advanceTimersByTimeAsync(10 * minute);
    });
    expect(lead().getByTestId(`${prefix}-session-eleven`)).toBeOnTheScreen();
  });
});
