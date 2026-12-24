import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, colors } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, openLucia, overview, subscription } from "./assistant-fixtures";

jest.setTimeout(20_000);

// 337i/337k (E-R05, E-R05T): with no classes left the class detail drops the
// disabled «Reservar para», says why in one neutral line and offers the payment.
describe("the class detail for a Client with no classes left", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says she has no classes and offers «Registrar pago» instead of a disabled booking", async () => {
    // Her last class went (booked from another device) while she browsed.
    let left = 1;
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () =>
        jsonResponse({
          ...overview,
          subscription: {
            status: "active",
            subscription: { ...subscription, remainingClassAllowance: left, extraClasses: 0 },
          },
        }),
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Reservar clase" }));
    left = 0;
    clearMobileQueryCache();
    await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Pilates \d/ }));

    const actions = await screen.findByTestId("session-detail-actions");
    // E-R03–E-R06 «pie-de-accion»: 4 under the content, 8 between its parts.
    expect(actions).toHaveStyle({ gap: 8, marginTop: 4 });
    await waitFor(() =>
      expect(within(actions).getByText("Lucía no tiene clases disponibles.")).toBeOnTheScreen(),
    );
    expect(
      within(actions).getByTestId("glyph-info", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(within(actions).getByText("Lucía no tiene clases disponibles.")).not.toHaveStyle({
      color: colors.destructivo,
    });
    expect(screen.queryByRole("button", { name: "Reservar para Lucía" })).toBeNull();
    expect(screen.queryByText(/0 clases disponibles/)).toBeNull();
    // 337d: the board's outlined button.
    const pay = within(actions).getByRole("button", { name: "Registrar pago" });
    expect(pay).toHaveStyle({ borderWidth: 1.5, minHeight: 52 });

    await fireEvent.press(pay);
    await waitFor(() => expect(screen.getByLabelText("Elige un plan")).toBeOnTheScreen());
  });

  // Audit 5-02 (decision P23): the API refuses a second sale until it is decided.
  it("offers no «Registrar pago» while her payment is in review", async () => {
    let left = 1;
    const screen = await openLucia({
      ...assistantRoutes(),
      "/api/v1/assistant/clients/client-lucia": () =>
        jsonResponse({
          ...overview,
          pendingPayment: { planName: "Paquete de 8 clases", submittedAt: "2026-11-28T14:00:00Z" },
          subscription: {
            status: "active",
            subscription: { ...subscription, remainingClassAllowance: left, extraClasses: 0 },
          },
        }),
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Reservar clase" }));
    left = 0;
    clearMobileQueryCache();
    await fireEvent.press(await screen.findByRole("button", { name: /^Reformer Pilates \d/ }));

    const actions = await screen.findByTestId("session-detail-actions");
    expect(
      await within(actions).findByText("Lucía no tiene clases disponibles."),
    ).toBeOnTheScreen();
    expect(within(actions).queryByRole("button", { name: "Registrar pago" })).toBeNull();
  });
});
