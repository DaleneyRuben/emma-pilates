import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, from, openLucia, session, until } from "./assistant-fixtures";

jest.setTimeout(20_000);

const todaySessions = `/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`;

async function openBooking(sessions: unknown[]) {
  const screen = await openLucia({
    ...assistantRoutes(),
    [todaySessions]: () => jsonResponse(sessions),
  });
  await fireEvent.press(screen.getByRole("button", { name: "Reservar clase" }));
  await waitFor(() => expect(screen.getByTestId("assistant-day-strip")).toBeOnTheScreen());
  return screen;
}

// Walkthrough 6 (option A), also for S07: an empty day says why and offers a way out.
describe("Assistant booking empty states (S07)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("offers every class when the chosen type has none today", async () => {
    const screen = await openBooking([session]);
    await waitFor(() => expect(screen.getByTestId("session-card-session-1")).toBeOnTheScreen());

    await fireEvent.press(screen.getByRole("button", { name: "Mat Pilates" }));
    expect(screen.getByText("Hoy no hay Mat Pilates")).toBeOnTheScreen();
    // Redesign E-R02: the state's one sentence, no second line.
    expect(screen.queryByText("Prueba otro día o mira todas las clases de este día.")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Ver todas las clases" }));
    expect(screen.getByTestId("session-card-session-1")).toBeOnTheScreen();
  });

  it("offers tomorrow when the day has no classes at all", async () => {
    const screen = await openBooking([]);

    await waitFor(() => expect(screen.getByText("Este día no hay clases")).toBeOnTheScreen());
    expect(screen.queryByText("Elige otro día de la semana para reservar.")).toBeNull();
    // Boards E-R02/E-R02a/E-R02b: the side drawing in its 148 pt disc.
    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({
      height: 168,
      width: 240,
    });
    await fireEvent.press(screen.getByRole("button", { name: "Ver mañana" }));
    expect(screen.getByLabelText(/^Hoy /)).toHaveProp("accessibilityState", { selected: false });
  });

  // FIX-090 (audit S8): a day whose classes were all cancelled says so.
  it("says every class of the day was cancelled", async () => {
    const screen = await openBooking([
      { ...session, cancellation: { cause: "minimum_not_met", cancelledAt: from, bookedCount: 0 } },
    ]);

    await waitFor(() =>
      expect(screen.getByText("Todas las clases de hoy se cancelaron")).toBeOnTheScreen(),
    );
    expect(screen.queryByText("Este día no hay clases")).toBeNull();
    expect(screen.queryByTestId("session-card-session-1")).toBeNull();
  });
});
