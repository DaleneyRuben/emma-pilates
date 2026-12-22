import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, formatStartTime } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, openLucia } from "./assistant-fixtures";
import { c15Sales, clientSale } from "./client-sales-fixtures";

jest.setTimeout(20_000);

const salesPath = "/api/v1/assistant/clients/client-lucia/sales";

// OQ-22 (a), E-C15/C15T: her sales on the ficha, with «Avisar a
// administración» on a sale of her own (BG-11).
describe("Ficha · Ventas", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("lists each sale with its amount and line, and reports only her own", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      [salesPath]: () => jsonResponse({ items: c15Sales() }),
    });

    const card = within(await screen.findByTestId("client-sales"));
    expect(screen.getByRole("header", { name: "Ventas" })).toBeOnTheScreen();
    expect(card.getByText("Trimestral 36 clases")).toBeOnTheScreen();
    expect(card.getByText("Bs 1.862")).toBeOnTheScreen();
    expect(card.getByText("Hoy · efectivo · Achumani · tuya")).toBeOnTheScreen();
    expect(card.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    expect(card.getByText("Bs 476")).toBeOnTheScreen();
    expect(card.getByText("2 nov · QR · tuya")).toBeOnTheScreen();
    expect(card.getByText("Avisaste a administración el 3 nov")).toBeOnTheScreen();
    expect(card.getAllByRole("button", { name: "Avisar a administración" })).toHaveLength(1);
    // 344u (E-C15): the rows share the last line of «Ventas».
    await waitFor(() => {
      expect(screen.getByTestId("client-overview-rows")).toHaveStyle({
        borderTopWidth: 0,
        marginTop: -10,
      });
    });
  });

  it("offers no report on someone else's sale or a voided one", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      [salesPath]: () =>
        jsonResponse({
          items: [
            clientSale({ soldByYou: false, soldAt: "2026-11-02T14:00:00.000Z" }),
            clientSale({ paymentId: "payment-3", state: "voided" }),
          ],
        }),
    });

    const card = within(await screen.findByTestId("client-sales"));
    expect(card.getByText("2 nov · efectivo · Achumani")).toBeOnTheScreen();
    expect(card.getByText("Hoy · efectivo · Achumani · tuya · anulada")).toBeOnTheScreen();
    expect(card.queryByRole("button", { name: "Avisar a administración" })).toBeNull();
  });

  it("draws nothing when she has no sales", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      [salesPath]: () => jsonResponse({ items: [] }),
    });

    await waitFor(() => expect(screen.getByTestId("client-plan-card")).toBeOnTheScreen());
    expect(screen.queryByTestId("client-sales")).toBeNull();
    expect(screen.queryByText("Ventas")).toBeNull();
  });

  // E-P08 sheet from the ficha, then E-P08a's quiet line and «Avisamos a administración».
  it("reports a mistake from the sheet and then says when", async () => {
    const reported = jest.fn();
    let reportedAt: string | null = null;
    const screen = await openLucia({
      ...assistantRoutes(),
      [salesPath]: () => jsonResponse({ items: [clientSale({ mistakeReportedAt: reportedAt })] }),
      "PUT /api/v1/assistant/payments/payment-1/mistake-report": (init) => {
        reported(JSON.parse(String(init?.body)));
        reportedAt = new Date().toISOString();
        return jsonResponse({ reason: "Cobré el plan de 8 clases y era el de 4.", reportedAt });
      },
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Avisar a administración" }));
    const sheet = within(await screen.findByTestId("sale-mistake-sheet"));
    expect(sheet.getByText("¿Te equivocaste en esta venta?")).toBeOnTheScreen();
    expect(sheet.getByText("Administración la revisa y la anula si hace falta.")).toBeOnTheScreen();
    expect(sheet.getByRole("button", { name: "Cerrar" })).toBeOnTheScreen();
    const send = sheet.getByTestId("sale-mistake-send");
    expect(send).toBeDisabled();

    await fireEvent.changeText(
      sheet.getByLabelText("¿Qué pasó?"),
      "  Cobré el plan de 8 clases y era el de 4. ",
    );
    await fireEvent.press(sheet.getByTestId("sale-mistake-send"));

    expect(await screen.findByText("Avisamos a administración")).toBeOnTheScreen();
    expect(reported).toHaveBeenCalledWith({ reason: "Cobré el plan de 8 clases y era el de 4." });
    await waitFor(() => expect(screen.queryByTestId("sale-mistake-sheet")).toBeNull());
    expect(
      await screen.findByText(
        `Avisaste a administración hoy, ${formatStartTime(reportedAt ?? "")}`,
      ),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Avisar a administración" })).toBeNull();
  });

  it("keeps the sheet open with a red notice when the report fails", async () => {
    const screen = await openLucia({
      ...assistantRoutes(),
      [salesPath]: () => jsonResponse({ items: [clientSale()] }),
      "PUT /api/v1/assistant/payments/payment-1/mistake-report": () =>
        jsonResponse({ code: "unexpected_error", status: 500 }, 500),
    });

    await fireEvent.press(await screen.findByRole("button", { name: "Avisar a administración" }));
    const sheet = within(await screen.findByTestId("sale-mistake-sheet"));
    await fireEvent.changeText(sheet.getByLabelText("¿Qué pasó?"), "Era otro plan.");
    await fireEvent.press(sheet.getByTestId("sale-mistake-send"));

    expect(
      await sheet.findByText("No pudimos avisar a administración. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.getByTestId("sale-mistake-sheet")).toBeOnTheScreen();
  });
});
