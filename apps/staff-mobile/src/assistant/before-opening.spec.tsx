import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { addCivilDays, boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { classRosterRoutes, coordinator } from "../schedule/class-roster-fixtures";
import { createStaffRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";
import {
  assistant,
  assistantRoutes,
  openLucia,
  overview,
  subscription,
} from "./assistant-fixtures";

jest.setTimeout(30_000);

const opening = addCivilDays(boliviaCivilDate(new Date()), 4);
const closed = {
  "/api/v1/studio-rules": () =>
    jsonResponse({ ...studioRules, openingDate: opening, bookingOpen: false }),
};
const luciaPath = "/api/v1/assistant/clients/client-lucia";
const plan = {
  ...subscription,
  remainingClassAllowance: 8,
  startsOn: opening,
  endsOn: addCivilDays(opening, 29),
};

// Owner, 2026-12-23 (boards AP): the team sees the schedule, but books for
// nobody until the studio opens booking.
describe("the team before booking opens", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says on her file that she cannot book yet, with no way to book", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      ...closed,
      [luciaPath]: () =>
        jsonResponse({
          ...overview,
          nextBooking: null,
          subscription: {
            status: "active",
            startsLater: true,
            subscription: plan,
            nextSubscription: plan,
          },
        }),
      [`${luciaPath}/bookings`]: () => jsonResponse([]),
    });

    expect(await screen.findByText("Todavía no puede reservar.")).toBeOnTheScreen();
    expect(screen.queryByText(/^Puede reservar desde/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Reservar clase" })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: /^Reservas/ }));
    await waitFor(() => expect(screen.getByText("No tiene reservas próximas")).toBeOnTheScreen());
    expect(screen.queryByRole("button", { name: "Reservar una clase" })).toBeNull();
  });

  it.each([
    ["assistant", assistant],
    ["coordinator", coordinator],
  ] as const)(
    "keeps the schedule in sight for the %s and adds nobody to a class",
    async (role, profile) => {
      const fetcher = routeFetcher(classRosterRoutes(profile, closed));
      const screen = await render(<App runtime={createStaffRuntime(fetcher, role)} />);
      await fireEvent.press(await screen.findByTestId("tab-schedule", {}, { timeout: 10_000 }));
      const row = await screen.findByTestId("schedule-session-session-1");

      expect(screen.queryByRole("button", { name: "Reservar para una clienta" })).toBeNull();
      const line = screen.queryByText(
        "Todavía no se puede reservar. Las clientas no ven el horario.",
      );
      expect(line === null).toBe(role === "coordinator");
      await fireEvent.press(row);
      await waitFor(() => expect(screen.getByText("Mariana Peña")).toBeOnTheScreen());
      expect(screen.queryByRole("button", { name: "Agregar una clienta" })).toBeNull();
    },
  );
});
