import { formatTitleDate } from "@pilates/api-contracts";
import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, hour, minute, openLucia, sessionDetail } from "./assistant-fixtures";

jest.setTimeout(20_000);

// MOB-048: S08 replaces the capacity bar with its frame's summary box: «N de
// M cupos disponibles» beside the seat pill («Con cupos» or «Completa») in a
// flat Blanco card (follow-up 87), with no bar and no label above it.
describe("Assistant Session detail capacity summary", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  async function openDetail(detail: typeof sessionDetail) {
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/sessions/session-1": () => jsonResponse(detail),
    });
    await fireEvent.press(screen.getByRole("button", { name: "Reservar clase" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: /^Reformer Pilates \d/ })).toBeOnTheScreen();
    });
    await fireEvent.press(screen.getByRole("button", { name: /^Reformer Pilates \d/ }));
    await waitFor(() => {
      expect(screen.getByTestId("capacity-summary")).toBeOnTheScreen();
    });
    // S07 stays mounted under the detail with its own seat pills, so the
    // assertions stay inside the box.
    const box = screen.getByTestId("capacity-summary");
    return { box, screen, summary: within(box) };
  }

  // E-R03: the class is the screen's 600 hero, radius 24, the booked share
  // «6/12» in `cifra-grande` (redesign round 2) over «reservas» and a bar.
  it("puts the booked share on the 600 hero with its progress bar", async () => {
    const { box, screen, summary } = await openDetail(sessionDetail);

    expect(box).toHaveStyle({ backgroundColor: "#DABDB8", borderRadius: 24 });
    expect(summary.getByText("6/12")).toHaveStyle({
      fontFamily: "Oranienbaum_400Regular",
      fontSize: 38,
    });
    expect(summary.getByText("reservas")).toBeOnTheScreen();
    expect(summary.getByTestId("capacity-bar")).toBeOnTheScreen();
    // A tint track, so the free places show on the rose card.
    expect(summary.getByTestId("capacity-track")).toHaveStyle({ backgroundColor: "#EFE1DD" });
    // Redesign E-R03: the date alone over the class, the time is in its row.
    expect(summary.getByText(formatTitleDate(sessionDetail.startsAt))).toBeOnTheScreen();
    expect(
      screen.queryByText("Se descuenta 1 clase de su plan. Le avisamos por notificación."),
    ).toBeNull();
  });

  it("marks a full class «Llena» and offers the waiting list", async () => {
    const { screen, summary } = await openDetail({
      ...sessionDetail,
      bookedCount: 12,
      availableSeats: 0,
      waitlistCount: 2,
    });

    expect(summary.getByText("12/12")).toBeOnTheScreen();
    expect(summary.getByText("reservas · 2 en espera")).toBeOnTheScreen();
    expect(summary.getByText("Llena")).toBeOnTheScreen();
    // E-R04 (owner decision 344n): the state is plain cacao words, with no box.
    expect(summary.getByText("Llena")).toHaveStyle({ color: "#6A4643" });
    expect(summary.getByTestId("capacity-full")).not.toHaveStyle({ backgroundColor: "#FFFDFA" });
    expect(
      screen.getByRole("button", { name: "Anotarla en la lista de espera" }),
    ).toBeOnTheScreen();
    // Redesign E-R04: the button alone, no loose line.
    expect(screen.queryByText("Si se libera un lugar, le avisamos a Lucía.")).toBeNull();
  });

  // Audit V02-06: inside the Cancellation Window the server takes nobody else.
  it("says the waiting list is closed 2 h 30 before the class", async () => {
    const soon = Date.now() + 2 * hour;
    const { screen } = await openDetail({
      ...sessionDetail,
      startsAt: new Date(soon).toISOString(),
      endsAt: new Date(soon + 50 * minute).toISOString(),
      bookedCount: 12,
      availableSeats: 0,
      waitlistCount: 2,
    });

    expect(await screen.findByText("La lista de espera ya está cerrada.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Anotarla en la lista de espera" })).toBeNull();
  });
});
