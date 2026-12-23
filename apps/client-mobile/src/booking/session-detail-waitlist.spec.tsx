import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { endsAt, openDetail, startsAt } from "./session-detail-test-support";

jest.setTimeout(20_000);

const entry = (id: string) => ({
  kind: "waitlist",
  waitlistEntryId: id,
  sessionId: "session-1",
  branchId: "branch-centro",
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  trainerPhoto: null,
  branchName: "Centro",
  startsAt: startsAt.toISOString(),
  endsAt: endsAt.toISOString(),
  capacity: 12,
  bookedCount: 12,
  attendeeInitials: [],
});

// C04g, C04n (owner D5/D6, plan option a): the detail knows she is on the
// waitlist from Mis reservas' list, tags the hero and lets her leave it.
describe("Client Session detail on the waitlist", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows the tag and «Salir» when reopened while on the waitlist", async () => {
    const { screen } = await openDetail(
      { "/api/v1/bookings": () => jsonResponse([entry("entry-1")]) },
      5,
      0,
    );

    const leave = await screen.findByRole("button", { name: "Salir de la lista de espera" });
    expect(leave).toBeEnabled();
    expect(
      within(screen.getByTestId("session-hero")).getByText("En lista de espera"),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Unirme a la lista de espera" })).toBeNull();
  });

  it("leaves the waitlist and offers to join again", async () => {
    const left = jest.fn();
    let upcoming = [entry("entry-1")];
    const { screen } = await openDetail(
      {
        "/api/v1/bookings": () => jsonResponse(upcoming),
        "DELETE /api/v1/waitlist-entries/entry-1": () => {
          left();
          upcoming = [];
          return new Response(null, { status: 204 });
        },
      },
      5,
      0,
    );

    await fireEvent.press(
      await screen.findByRole("button", { name: "Salir de la lista de espera" }),
    );

    expect(
      await screen.findByRole("button", { name: "Unirme a la lista de espera" }),
    ).toBeOnTheScreen();
    expect(left).toHaveBeenCalledTimes(1);
    expect(within(screen.getByTestId("session-hero")).queryByText("En lista de espera")).toBeNull();
  });

  it("leaves with the entry the join answered", async () => {
    const left = jest.fn();
    const { screen } = await openDetail(
      {
        "POST /api/v1/sessions/session-1/waitlist-entries": () =>
          jsonResponse({ id: "entry-9" }, 201),
        "DELETE /api/v1/waitlist-entries/entry-9": () => {
          left();
          return new Response(null, { status: 204 });
        },
      },
      5,
      0,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Unirme a la lista de espera" }));
    await fireEvent.press(
      await screen.findByRole("button", { name: "Salir de la lista de espera" }),
    );

    await waitFor(() => expect(left).toHaveBeenCalledTimes(1));
  });

  it("says so in red when leaving fails", async () => {
    const { screen } = await openDetail(
      {
        "/api/v1/bookings": () => jsonResponse([entry("entry-1")]),
        "DELETE /api/v1/waitlist-entries/entry-1": () =>
          jsonResponse({ code: "internal", status: 500 }, 500),
      },
      5,
      0,
    );

    await fireEvent.press(
      await screen.findByRole("button", { name: "Salir de la lista de espera" }),
    );

    expect(
      await screen.findByText("No pudimos sacarte de la lista de espera. Inténtalo de nuevo."),
    ).toHaveStyle({ color: "#A04640" });
    expect(screen.getByRole("button", { name: "Salir de la lista de espera" })).toBeOnTheScreen();
  });

  it("says to check the connection when leaving never reaches the server", async () => {
    const { screen } = await openDetail(
      {
        "/api/v1/bookings": () => jsonResponse([entry("entry-1")]),
        "DELETE /api/v1/waitlist-entries/entry-1": () => {
          throw new TypeError("Network request failed");
        },
      },
      5,
      0,
    );

    await fireEvent.press(
      await screen.findByRole("button", { name: "Salir de la lista de espera" }),
    );

    expect(
      await screen.findByText(
        "No pudimos sacarte de la lista de espera. Revisa tu conexión e inténtalo otra vez.",
      ),
    ).toBeOnTheScreen();
  });

  it("says a freed place in the footer notice", async () => {
    const { screen } = await openDetail(
      {
        "POST /api/v1/sessions/session-1/waitlist-entries": () =>
          jsonResponse({ code: "session_has_capacity", status: 409 }, 409),
      },
      5,
      0,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Unirme a la lista de espera" }));

    expect(await screen.findByText("Se liberó un lugar: ya puedes reservar.")).toBeOnTheScreen();
  });
});
