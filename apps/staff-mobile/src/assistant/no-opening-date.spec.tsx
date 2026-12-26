import { cleanup } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse, studioRules } from "../test-support";
import { assistantRoutes, openLucia, overview, subscription } from "./assistant-fixtures";

jest.setTimeout(30_000);

const line = "Podrás vender planes cuando haya fecha de apertura.";
const noDate = {
  "/api/v1/studio-rules": () =>
    jsonResponse({ ...studioRules, openingDate: null, bookingOpen: false }),
};
const luciaPath = "/api/v1/assistant/clients/client-lucia";

// Owner, 2026-12-26: without an opening date the desk sells no Plan either.
describe("the desk while the studio has no opening date", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says when she can sell in place of «Registrar pago» for who has no plan", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      ...noDate,
      [luciaPath]: () =>
        jsonResponse({
          ...overview,
          nextBooking: null,
          subscription: { status: "none", subscription: null },
        }),
    });

    expect(await screen.findByText(line)).toBeOnTheScreen();
    expect(screen.getByText("Sin plan activo")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Registrar pago" })).toBeNull();
  });

  it("says it under the plan of who has one", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      ...noDate,
      [luciaPath]: () =>
        jsonResponse({
          ...overview,
          nextBooking: null,
          subscription: { status: "active", subscription },
        }),
    });

    expect(await screen.findByText(line)).toBeOnTheScreen();
    expect(screen.getByText("Todavía no puede reservar.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Registrar pago" })).toBeNull();
  });
});
