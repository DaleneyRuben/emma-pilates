import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, colors } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import {
  assistantRoutes,
  expiredOverview,
  openLucia,
  overview,
  subscription,
} from "./assistant-fixtures";

jest.setTimeout(20_000);

jest.mock("./load-receipt-upload", () => ({
  loadReceiptUpload: async () => ({
    chooseTransferReceipt: async () => ({ imageAssetId: "asset-1" }),
  }),
}));

const png = () =>
  new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "Content-Type": "image/png" } });

async function openRegisterPayment(extra: Record<string, (init?: RequestInit) => Response>) {
  const screen = await openLucia({
    ...assistantRoutes(),
    "/api/v1/assistant/clients/client-lucia": () => jsonResponse(expiredOverview),
    "/api/v1/transfer-instructions/qr": png,
    ...extra,
  });
  await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
  await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));
  await waitFor(() => expect(screen.getByLabelText("Registrar pago")).toBeOnTheScreen());
  return screen;
}

// Walkthrough 21: one «¿Cómo paga?» choice; the photo alone never sends (FIX-028).
describe("Registrar pago by QR (S10)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows the studio QR and sends the photographed receipt only on «Enviar comprobante»", async () => {
    const sent = jest.fn();
    const screen = await openRegisterPayment({
      "POST /api/v1/assistant/clients/client-lucia/transfer-payments": (init) => {
        sent(JSON.parse(String(init?.body)));
        return jsonResponse({ id: "payment-1", state: "pending" }, 201);
      },
    });

    await fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));
    // E-P05: the QR and one line, no amount beside it.
    expect(screen.queryByText("Monto exacto a transferir")).toBeNull();
    expect(screen.getByText("QR del estudio · muéstraselo a la clienta")).toBeOnTheScreen();
    expect(screen.getByLabelText("QR del estudio para transferir")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Confirmar Bs 560 en efectivo" })).toBeNull();
    expect(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" })).toBeDisabled();

    await fireEvent.press(screen.getByRole("button", { name: "Fotografiar comprobante" }));
    await waitFor(() => expect(screen.getByText("Comprobante listo")).toBeOnTheScreen());
    expect(screen.queryByText("Todavía no se envió")).toBeNull();
    // 344u (E-P05c): right under the QR's line, «Cambiar» at its end.
    expect(screen.getByTestId("studio-qr-card")).toHaveStyle({ borderBottomWidth: 1 });
    expect(screen.getByTestId("front-desk-change")).toHaveStyle({ paddingRight: 0 });
    expect(sent).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" }));
    await waitFor(() => expect(screen.getByText("Comprobante enviado")).toBeOnTheScreen());
    // Board E-P07: the check on a 56 pt rosa 100 disc inside the white resultado card.
    expect(screen.getByTestId("payment-done-result")).toHaveStyle({
      backgroundColor: "transparent",
      borderRadius: 0,
    });
    expect(
      within(screen.getByTestId("payment-done-result")).getByTestId("state-screen-disc", {
        includeHiddenElements: true,
      }),
    ).toHaveStyle({ backgroundColor: "#EFE1DD", height: 56, width: 56 });
    expect(sent).toHaveBeenCalledWith(
      expect.objectContaining({
        planId: "plan-8",
        branchId: "branch-centro",
        imageAssetId: "asset-1",
      }),
    );
    // E-P07: no «Estado» row, and the note says when she can book.
    expect(screen.queryByText("En revisión")).toBeNull();
    expect(
      screen.getByText("Lucía podrá reservar cuando administración confirme el pago."),
    ).toBeOnTheScreen();
  });

  // Owner, 2026-11-28 (item 6): «Pide factura» on the QR path, prefilled from
  // her last sale like the cash one, and sent with the transfer.
  it("sends the invoice data with the QR transfer", async () => {
    const sent = jest.fn();
    const screen = await openRegisterPayment({
      "/api/v1/assistant/clients/client-lucia/invoice-data": () =>
        jsonResponse({ invoiceData: { taxId: "4567891", name: "Lucía Fernández" } }),
      "POST /api/v1/assistant/clients/client-lucia/transfer-payments": (init) => {
        sent(JSON.parse(String(init?.body)));
        return jsonResponse({ id: "payment-1", state: "pending" }, 201);
      },
    });

    await fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));
    const toggle = await screen.findByRole("switch", { name: "Pide factura" });
    expect(toggle).toHaveProp("accessibilityState", { checked: true });
    expect(screen.getByLabelText("NIT o CI")).toHaveProp("value", "4567891");
    await fireEvent.press(screen.getByRole("button", { name: "Fotografiar comprobante" }));
    await waitFor(() => expect(screen.getByText("Comprobante listo")).toBeOnTheScreen());

    await fireEvent.changeText(screen.getByLabelText("NIT o CI"), "");
    expect(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" })).toBeDisabled();
    expect(screen.getByText("Completa el NIT o CI")).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText("NIT o CI"), "1020304050");
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" }));

    await waitFor(() => expect(screen.getByText("Comprobante enviado")).toBeOnTheScreen());
    expect(sent).toHaveBeenCalledWith(
      expect.objectContaining({
        imageAssetId: "asset-1",
        invoiceData: { taxId: "1020304050", name: "Lucía Fernández" },
      }),
    );
  });

  it("sends no invoice data with the switch off", async () => {
    const sent = jest.fn();
    const screen = await openRegisterPayment({
      "/api/v1/assistant/clients/client-lucia/invoice-data": () =>
        jsonResponse({ invoiceData: null }),
      "POST /api/v1/assistant/clients/client-lucia/transfer-payments": (init) => {
        sent(JSON.parse(String(init?.body)));
        return jsonResponse({ id: "payment-1", state: "pending" }, 201);
      },
    });

    await fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));
    expect(screen.getByRole("switch", { name: "Pide factura" })).toHaveProp("accessibilityState", {
      checked: false,
    });
    await fireEvent.press(screen.getByRole("button", { name: "Fotografiar comprobante" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" })).toBeEnabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" }));

    await waitFor(() => expect(sent).toHaveBeenCalled());
    expect(sent.mock.calls[0][0]).not.toHaveProperty("invoiceData");
  });

  // Walkthrough 2 n.º 37: a next Plan is scheduled, not activated.
  it("says the next Plan is scheduled and from which day", async () => {
    const screen = await openRegisterPayment({
      "/api/v1/assistant/clients/client-lucia": () =>
        jsonResponse({
          ...overview,
          subscription: { status: "active", subscription, renewalStartsOn: "2026-10-13" },
        }),
      "/api/v1/studio-rules": () =>
        jsonResponse({ cancellationWindowHours: 2.5, openingDate: null, startDateLimitDays: 14 }),
      "POST /api/v1/assistant/clients/client-lucia/transfer-payments": () =>
        jsonResponse({ id: "payment-1", state: "pending" }, 201),
    });

    await fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));
    await fireEvent.press(screen.getByTestId("start-date-2026-10-20"));
    await fireEvent.press(screen.getByRole("button", { name: "Fotografiar comprobante" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" })).toBeEnabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" }));

    await waitFor(() => expect(screen.getByText("Comprobante enviado")).toBeOnTheScreen());
    expect(
      screen.getByText("Administración confirma el pago y programa el plan."),
    ).toBeOnTheScreen();
    expect(screen.getByText("Empieza")).toBeOnTheScreen();
    expect(screen.getByText("mar 20 oct")).toBeOnTheScreen();
  });

  // 337k (E-P02a, E-P02aT): a payment in review leaves only the header, the
  // client and «A cobrar» with one neutral line; the form that cannot be sent goes.
  it("drops the form and says the payment is in review", async () => {
    const screen = await openRegisterPayment({
      "POST /api/v1/assistant/clients/client-lucia/cash-payments": () =>
        jsonResponse({ code: "payment_pending_exists" }, 409),
    });

    await fireEvent.press(screen.getByRole("radio", { name: "Efectivo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 560 en efectivo" }));

    const notice = await screen.findByTestId("payment-in-review");
    expect(within(notice).getByText("La clienta tiene un pago en revisión.")).not.toHaveStyle({
      color: colors.destructivo,
    });
    expect(
      within(notice).getByTestId("glyph-info", { includeHiddenElements: true }),
    ).toBeOnTheScreen();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByLabelText("Registrar pago")).toBeOnTheScreen();
    expect(screen.getByTestId("payment-charge-block")).toBeOnTheScreen();
    expect(screen.getByText("A cobrar")).toBeOnTheScreen();
    expect(screen.queryByRole("radiogroup", { name: "Cómo paga" })).toBeNull();
    expect(screen.queryByText("Empieza")).toBeNull();
    expect(screen.queryByText("Pide factura")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Confirmar Bs 560/ })).toBeNull();
  });
});
