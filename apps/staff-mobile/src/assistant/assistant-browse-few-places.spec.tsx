import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, from, openLucia, session, until } from "./assistant-fixtures";

jest.setTimeout(20_000);

const hour = 60 * 60_000;
const later = (id: string, hoursAhead: number, availableSeats: number) => {
  const startsAt = new Date(Date.now() + hoursAhead * hour);
  return {
    ...session,
    id,
    startsAt: startsAt.toISOString(),
    endsAt: new Date(startsAt.getTime() + 50 * 60_000).toISOString(),
    bookedCount: 12 - availableSeats,
    availableSeats,
  };
};

// Owner, 2026-11-28: «Reservar una clase» for a Client warns of the last
// places as the Client app's Reservar does, from 3 places left.
describe("the Assistant's class list for a Client", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says how few places are left from 3, and the count from 4", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia/bookings": () => jsonResponse([]),
      [`/api/v1/sessions?branchId=branch-centro&from=${encodeURIComponent(from)}&until=${encodeURIComponent(until)}&limit=100&includeCancelled=true`]:
        () =>
          jsonResponse([
            later("s-next", 1, 2),
            later("s-four", 2, 4),
            later("s-three", 3, 3),
            later("s-one", 4, 1),
          ]),
    });
    await fireEvent.press(screen.getByRole("button", { name: "Reservar clase" }));
    await waitFor(() => expect(screen.getByTestId("session-card-s-four")).toBeOnTheScreen());
    // Redesign E-R01 (rule 1): the back control names the client's file it returns to.
    expect(screen.getByRole("button", { name: /^Volver a \S/ })).toBeOnTheScreen();

    expect(
      within(screen.getByTestId("session-card-s-next")).getByText(
        "10/12 reservas · quedan 2 lugares",
      ),
    ).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("session-card-s-four")).getByText("8/12 reservas"),
    ).toBeOnTheScreen();
    // Test session (item 4): the warning on its own line, «9/12 reservas» at the end.
    const three = within(screen.getByTestId("session-card-s-three"));
    expect(three.getByTestId("class-row-note")).toHaveTextContent("Quedan 3 lugares");
    expect(three.getByText("9/12 reservas")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("session-card-s-one")).getByTestId("class-row-note"),
    ).toHaveTextContent("Queda 1 lugar");
  });
});
