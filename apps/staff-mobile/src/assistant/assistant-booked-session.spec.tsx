import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { measureCard } from "../card-drawing-test-support";
import { assistantRoutes, farBooking, openLucia, waitlistEntry } from "./assistant-fixtures";

jest.setTimeout(20_000);

// UX-003: a Session the Client is already booked into is marked on S07 and
// S08 shows the booked state instead of «Reservar», so the Assistant is not
// refused after the last tap (UX-001 finding S2).
const bookedSession = { ...farBooking, bookingId: "booking-session-1", sessionId: "session-1" };

function bookedRoutes() {
  return {
    ...assistantRoutes(),
    "/api/v1/assistant/clients/client-lucia/bookings": () =>
      jsonResponse([bookedSession, waitlistEntry]),
  };
}

async function openBrowse(routes: ReturnType<typeof bookedRoutes>) {
  const screen = await openLucia(routes);
  await fireEvent.press(screen.getByRole("button", { name: "Reservar clase" }));
  await waitFor(() => {
    expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
  });
  return screen;
}

describe("Assistant booked Session", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  // As today's next class it leads as the hero, which says it in place of the
  // places (ClaseE, FIX-089); a later row would take the Rubor pill.
  it("marks the Client's own booking on the list with «Ya reservada»", async () => {
    const screen = await openBrowse(bookedRoutes());

    const card = within(
      screen.getByRole("button", {
        name: /^Reformer Pilates \d.*, Ya reservada, Próxima/,
      }),
    );
    await waitFor(() => {
      expect(card.getByText("Ya reservada")).toBeOnTheScreen();
    });
    expect(card.queryByText("6/12 reservas")).toBeNull();
    // Rule 13: with the class's drawing, the state reads as the hero's plain label.
    expect(card.getByText("Ya reservada")).toHaveStyle({ color: "#6A4643" });
    const restore = await measureCard(card.getByText(/ · Reformer Pilates$/));
    expect(
      screen.getByTestId(/^session-card-.*-figure$/, { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    await restore();
  });

  it("keeps the seat count on a Session she only waits for", async () => {
    const screen = await openBrowse({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia/bookings": () =>
        jsonResponse([{ ...waitlistEntry, sessionId: "session-1" }]),
    });

    const card = within(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    expect(card.getByText("6/12 reservas")).toBeOnTheScreen();
    expect(card.queryByText("Ya reservada")).toBeNull();
  });

  it("shows the booked state on the detail instead of the «Reservar» button", async () => {
    const screen = await openBrowse(bookedRoutes());

    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    await waitFor(() => {
      // Redesign E-R03a: the short state in the action block.
      expect(screen.getByText("Ya tiene esta clase reservada.")).toBeOnTheScreen();
    });
    expect(screen.queryByRole("button", { name: "Reservar para Lucía" })).toBeNull();
    expect(
      screen.queryByText("Se descuenta 1 clase de su plan. Le avisamos por notificación."),
    ).toBeNull();
    expect(screen.getByText("reservas")).toBeOnTheScreen();
  });
});
