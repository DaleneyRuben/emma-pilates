import { cleanup, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, expiredOverview, openLucia, overview } from "./assistant-fixtures";

jest.setTimeout(20_000);

// Test session (item 3): with a QR payment in review the ficha said only «Sin
// plan activo»; it now says the payment is in review, as the Client sees it.
describe("the Staff client overview with a payment in review", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says the payment is in review instead of «Sin plan activo»", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () =>
        jsonResponse({
          ...expiredOverview,
          subscription: { status: "none", subscription: null },
          pendingPayment: {
            planName: "Paquete de 8 clases",
            submittedAt: "2026-11-28T14:00:00.000Z",
          },
        }),
    });

    // E-C10a: «Pago por revisar» / «Paquete de 12 clases · lo confirma administración».
    expect(await screen.findByText("Pago por revisar")).toBeOnTheScreen();
    expect(screen.getByText("Paquete de 8 clases · lo confirma administración")).toBeOnTheScreen();
    expect(screen.queryByText("Sin plan activo")).toBeNull();
    // R22: the row of «En pausa», with the document icon on its disc.
    const card = within(screen.getByTestId("client-payment-in-review"));
    expect(card.getByTestId("glyph-document", { includeHiddenElements: true })).toBeOnTheScreen();
    expect(card.getByTestId("plain-row-disc")).toBeOnTheScreen();
    expect(card.getByText("Pago por revisar")).toHaveStyle({ fontSize: 16 });
    expect(card.queryByTestId("glyph-receipt", { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByRole("button", { name: "Registrar pago" })).toBeNull();
    expect(screen.getByTestId("client-payment-in-review")).toHaveStyle({ borderRadius: 0 });
  });

  // Audit 5-02 (decision P23): the API refuses a second sale until it is decided.
  it("says it under her plan and offers no «Registrar pago»", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () =>
        jsonResponse({
          ...overview,
          pendingPayment: {
            planName: "Paquete de 8 clases",
            submittedAt: "2026-11-28T14:00:00.000Z",
          },
        }),
    });

    expect(await screen.findByText("Pago por revisar")).toBeOnTheScreen();
    expect(screen.getByText("Paquete de 8 clases · lo confirma administración")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Registrar pago" })).toBeNull();
    expect(screen.getByRole("button", { name: "Reservar clase" })).toBeOnTheScreen();
  });
});
