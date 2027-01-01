import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, textVariants } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, openLucia } from "./assistant-fixtures";

jest.setTimeout(20_000);

const hidden = { includeHiddenElements: true };

// MOB-041: S21's frame centres a quiet calendar, a titulo-fila title, a note, and
// «Reservar una clase» under them; S07's «Sucursal:» row ends in a 16 pt
// Texto tenue chevron pointing down.
describe("Assistant Client Bookings empty state", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("draws the v2 calendar disc, title, note, and booking action", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia/bookings": () => jsonResponse([]),
    });

    await fireEvent.press(screen.getByTestId("client-overview-bookings"));
    await waitFor(() => {
      expect(screen.getByText("No tiene reservas próximas")).toBeOnTheScreen();
    });
    expect(screen.getByText("No tiene reservas próximas")).toHaveStyle(
      textVariants["titulo-seccion"],
    );
    // Board E-R09: the side drawing in its 148 pt disc, in place of the glyph.
    expect(screen.getByTestId("empty-state-illustration")).toHaveStyle({ height: 168, width: 240 });
    expect(screen.queryByTestId("empty-state-icon-calendar", hidden)).toBeNull();
    // §3.6: an empty state is its drawing and one sentence, no second line.
    expect(
      screen.queryByText("Puedes reservarle una clase desde el horario del estudio."),
    ).toBeNull();
    // STA-035: on a short phone it scrolls, so the button clears the bar.
    expect(
      within(screen.getByTestId("bookings-empty")).getByText("No tiene reservas próximas"),
    ).toBeOnTheScreen();
    const action = screen.getByTestId("empty-state-action");
    expect(action).toHaveStyle({ marginTop: 8, width: "100%" });

    await fireEvent.press(screen.getByRole("button", { name: "Reservar una clase" }));
    // Redesign E-R01: no banner, the header names her; the Branch line follows.
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Sucursal: Centro" })).toBeOnTheScreen();
    });
    expect(screen.queryByTestId("client-banner")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Sucursal: Centro" }));
    expect(screen.getByRole("button", { name: "Urubó" })).toBeOnTheScreen();
  });
});
