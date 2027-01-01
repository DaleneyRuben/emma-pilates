import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { AppState, type AppStateStatus } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

// The class is on Tuesday 6 October 2026 at 08:00 in Bolivia.
const mondayNight = new Date("2026-10-06T01:00:00.000Z");
const tuesdayMorning = new Date("2026-10-06T11:00:00.000Z");
const booking = {
  kind: "booking",
  bookingId: "booking-1",
  sessionId: "session-1",
  branchId: "branch-1",
  classTypeName: "Mat Pilates",
  trainerName: "Daniela Ortiz",
  branchName: "Achumani",
  startsAt: "2026-10-06T12:00:00.000Z",
  endsAt: "2026-10-06T12:50:00.000Z",
};
const subscription = {
  id: "subscription-1",
  planName: "8 clases",
  originalClassAllowance: 8,
  remainingClassAllowance: 6,
  startsOn: "2026-09-20",
  endsOn: "2026-10-19",
};

describe("the next class when the app comes back on another day", () => {
  const listeners = new Set<(state: AppStateStatus) => void>();

  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask", "setImmediate"] });
    listeners.clear();
    jest.spyOn(AppState, "addEventListener").mockImplementation((type, listener) => {
      const heard = listener as (state: AppStateStatus) => void;
      if (type === "change") listeners.add(heard);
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

  const openAt = async (now: Date) => {
    jest.setSystemTime(now);
    await render(
      <App
        runtime={createClientRuntime(
          routeFetcher({
            "/api/v1/clients/current": () =>
              jsonResponse({ id: "client-1", name: "Valeria Quispe", email: "v@example.com" }),
            "/api/v1/clients/current/subscription": () =>
              jsonResponse({ status: "active", subscription }),
            "/api/v1/bookings": () => jsonResponse([booking]),
          }),
        )}
      />,
    );
    await screen.findByText(/^Tu próxima clase · /);
  };
  const returnAt = async (now: Date) => {
    const change = (state: AppStateStatus) =>
      act(async () => [...listeners].forEach((listener) => listener(state)));
    await change("background");
    jest.setSystemTime(now);
    await change("active");
    await act(async () => {
      await jest.advanceTimersByTimeAsync(1_000);
    });
  };

  it("says today on Inicio once the day of the class arrives", async () => {
    await openAt(mondayNight);
    expect(screen.getByText("Tu próxima clase · mañana")).toBeOnTheScreen();
    expect(screen.queryByText("Mañana")).toBeNull();

    await returnAt(tuesdayMorning);

    expect(screen.getByText("Tu próxima clase · hoy")).toBeOnTheScreen();
    // CLI-035: the day is over the hour, and nowhere else on the card.
    expect(screen.queryByText("Hoy")).toBeNull();
    expect(screen.queryByText("Mañana")).toBeNull();
  });

  it("says today in Mis reservas too", async () => {
    await openAt(mondayNight);
    await fireEvent.press(screen.getByTestId("tab-bookings"));
    await waitFor(() => expect(screen.getByText("Próxima · mañana")).toBeOnTheScreen());

    await returnAt(tuesdayMorning);

    expect(screen.getByText("Próxima · hoy")).toBeOnTheScreen();
  });

  it("keeps saying tomorrow when it comes back the same night", async () => {
    await openAt(mondayNight);

    await returnAt(new Date("2026-10-06T02:30:00.000Z"));

    expect(screen.getByText("Tu próxima clase · mañana")).toBeOnTheScreen();
  });
});
