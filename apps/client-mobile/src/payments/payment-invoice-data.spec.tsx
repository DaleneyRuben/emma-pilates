import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, encodeBase64 } from "@pilates/mobile-core";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { jsonResponse, routeFetcher } from "../test-support";
import { forgetReceipt } from "./kept-receipt";
import { baseRoutes, intent, openPlanDetail, payment, receiptBytes } from "./purchase-test-support";

jest.setTimeout(30_000);

const ana = { taxId: "4567891", name: "Ana Pérez" };
const guzman = { taxId: "78228282", name: "Guzman" };
const hidden = { includeHiddenElements: true };

type Saved = {
  last?: typeof ana | null;
  saved?: typeof ana | null;
  every?: boolean;
  read?: () => Response;
  save?: () => Response;
};

// The receipt is uploaded, verified, and attached in one go.
const receiptRoutes = {
  "POST /api/v1/uploads": () =>
    jsonResponse(
      {
        id: "asset-1",
        uploadUrl: "/api/v1/uploads/asset-1/object",
        expiresAt: "2026-09-21T15:15:00.000Z",
      },
      201,
    ),
  "PUT /api/v1/uploads/asset-1/object": () => new Response(null, { status: 204 }),
  "POST /api/v1/uploads/asset-1/finalize": () =>
    jsonResponse({ id: "asset-1", state: "processing" }, 202),
  "/api/v1/uploads/asset-1": () =>
    jsonResponse({ id: "asset-1", state: "ready", mediaType: "image/jpeg" }),
  "POST /api/v1/purchase-intents/intent-1/receipt": () =>
    jsonResponse({ ...intent, receiptAttached: true }),
};

async function openPaymentWithReceipt({
  last = null,
  saved = null,
  every = false,
  read,
  save,
}: Saved = {}) {
  const submitted = jest.fn();
  const stored = jest.fn();
  const screen = await openPlanDetail(
    routeFetcher({
      ...baseRoutes(0),
      ...receiptRoutes,
      "/api/v1/clients/current/invoice-data":
        read ??
        (() =>
          jsonResponse({ invoiceData: last, savedInvoiceData: saved, invoiceEveryPayment: every })),
      "PUT /api/v1/clients/current/invoice-data": (init) => {
        const body = JSON.parse(String(init?.body));
        stored(body);
        if (save !== undefined) return save();
        return jsonResponse({
          savedInvoiceData: body.invoiceData,
          invoiceEveryPayment: body.invoiceEveryPayment,
        });
      },
      "POST /api/v1/purchase-intents": () => jsonResponse(intent, 201),
      "POST /api/v1/purchase-intents/intent-1/submit": (init) => {
        submitted(JSON.parse(String(init?.body)));
        return jsonResponse(payment, 201);
      },
      // No Payment exists until the receipt is sent (follow-up 246: a
      // pending one turns Inicio into «Tu pago está en revisión»).
      "/api/v1/payments/current": () =>
        submitted.mock.calls.length === 0
          ? jsonResponse({ code: "payment_not_found", status: 404 }, 404)
          : jsonResponse(payment),
    }),
  );
  await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));
  await waitFor(() => {
    expect(screen.getByText("2 · Sube tu comprobante")).toBeOnTheScreen();
  });
  await fireEvent.press(
    screen.getByRole("button", { name: "Sube tu comprobante de transferencia" }),
  );
  await waitFor(
    () => {
      expect(screen.getByText("Falta enviarlo")).toBeOnTheScreen();
    },
    { timeout: 10_000 },
  );
  return { screen, stored, submitted };
}

const invoiceSwitch = (screen: Awaited<ReturnType<typeof openPaymentWithReceipt>>["screen"]) =>
  screen.getByRole("switch", { name: "Factura" });

// Follow-up 294 §3: one «Factura» row under the receipt, from the data she
// saved once; the switch decides this payment only.
describe("Client payment invoice row", () => {
  beforeEach(() => {
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file:///receipt.png", mimeType: "image/png", width: 10, height: 10 }],
    } as never);
    jest
      .mocked(ImageManipulator.manipulateAsync)
      .mockResolvedValue({ uri: "file:///receipt.jpg", width: 10, height: 10 });
    jest.mocked(FileSystem.readAsStringAsync).mockResolvedValue(encodeBase64(receiptBytes));
  });

  afterEach(async () => {
    await cleanup();
    // A photo still on its way up is kept when it ends: not for the next test.
    await forgetReceipt();
    clearMobileQueryCache();
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockReset();
    jest.mocked(FileSystem.readAsStringAsync).mockReset();
  });

  it("asks for the invoice with her saved data by default (C10b)", async () => {
    const { screen, stored, submitted } = await openPaymentWithReceipt({
      saved: guzman,
      every: true,
    });

    expect(invoiceSwitch(screen)).toHaveProp("accessibilityState", { checked: true });
    expect(screen.getByText("NIT 78228282 · Guzman")).toBeOnTheScreen();
    expect(screen.getByTestId("payment-invoice-icon", hidden)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));

    await waitFor(() => expect(submitted).toHaveBeenCalledWith({ invoiceData: guzman }));
    expect(stored).not.toHaveBeenCalled();
  });

  it("skips the invoice for this payment only when she turns it off (C10w)", async () => {
    const { screen, stored, submitted } = await openPaymentWithReceipt({
      saved: guzman,
      every: true,
    });

    await fireEvent.press(invoiceSwitch(screen));
    expect(invoiceSwitch(screen)).toHaveProp("accessibilityState", { checked: false });
    expect(screen.getByText("Sin factura en este pago")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));

    await waitFor(() => expect(submitted).toHaveBeenCalledWith({ invoiceData: null }));
    expect(stored).not.toHaveBeenCalled();
  });

  it("shows her saved data switched off when she asks for no invoice by default", async () => {
    const { screen, submitted } = await openPaymentWithReceipt({ saved: guzman, every: false });

    expect(invoiceSwitch(screen)).toHaveProp("accessibilityState", { checked: false });
    expect(screen.getByText("NIT 78228282 · Guzman")).toBeOnTheScreen();
    expect(screen.queryByText("Sin factura en este pago")).toBeNull();

    await fireEvent.press(invoiceSwitch(screen));
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));
    await waitFor(() => expect(submitted).toHaveBeenCalledWith({ invoiceData: guzman }));
  });

  it("asks for the data once and saves it for the next payments (C10x, C10z)", async () => {
    const { screen, stored, submitted } = await openPaymentWithReceipt();

    expect(invoiceSwitch(screen)).toHaveProp("accessibilityState", { checked: false });
    await fireEvent.press(invoiceSwitch(screen));
    const sheet = within(await screen.findByTestId("invoice-data-sheet"));
    expect(sheet.getByText("Datos de facturación")).toBeOnTheScreen();
    expect(sheet.getByLabelText("NIT o CI")).toHaveProp("value", "");
    expect(sheet.getByRole("switch", { name: "Guardar para próximos pagos" })).toHaveProp(
      "accessibilityState",
      { checked: true },
    );
    expect(sheet.getByRole("button", { name: "Usar en este pago" })).toBeDisabled();
    // C10z: the reason is the disabled button's label (P0A), with no full stop.
    expect(sheet.getByText("Completa el NIT o CI")).toBeOnTheScreen();

    await fireEvent.changeText(sheet.getByLabelText("NIT o CI"), "1020304050");
    await fireEvent.changeText(sheet.getByLabelText("Nombre o razón social"), "Estudio Ana SRL");
    await fireEvent.press(sheet.getByRole("button", { name: "Usar en este pago" }));

    const company = { taxId: "1020304050", name: "Estudio Ana SRL" };
    await waitFor(() =>
      expect(stored).toHaveBeenCalledWith({ invoiceData: company, invoiceEveryPayment: true }),
    );
    expect(invoiceSwitch(screen)).toHaveProp("accessibilityState", { checked: true });
    expect(screen.getByText("NIT 1020304050 · Estudio Ana SRL")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));
    await waitFor(() => expect(submitted).toHaveBeenCalledWith({ invoiceData: company }));
  });

  it("prefills the empty sheet with her last sale's data", async () => {
    const { screen } = await openPaymentWithReceipt({ last: ana });

    await fireEvent.press(invoiceSwitch(screen));
    const sheet = within(await screen.findByTestId("invoice-data-sheet"));
    expect(sheet.getByLabelText("NIT o CI")).toHaveProp("value", "4567891");
    expect(sheet.getByLabelText("Nombre o razón social")).toHaveProp("value", "Ana Pérez");
  });

  it("changes the data for this payment only from the row (C10y)", async () => {
    const { screen, stored, submitted } = await openPaymentWithReceipt({
      saved: guzman,
      every: true,
    });

    await fireEvent.press(screen.getByRole("button", { name: "Factura, NIT 78228282 · Guzman" }));
    const sheet = within(await screen.findByTestId("invoice-data-sheet"));
    expect(sheet.getByLabelText("NIT o CI")).toHaveProp("value", "78228282");
    await fireEvent.changeText(sheet.getByLabelText("Nombre o razón social"), "Guzman SRL");
    await fireEvent.press(sheet.getByRole("switch", { name: "Guardar para próximos pagos" }));
    await fireEvent.press(sheet.getByRole("button", { name: "Usar en este pago" }));

    expect(screen.getByText("NIT 78228282 · Guzman SRL")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));
    await waitFor(() =>
      expect(submitted).toHaveBeenCalledWith({
        invoiceData: { taxId: "78228282", name: "Guzman SRL" },
      }),
    );
    expect(stored).not.toHaveBeenCalled();
  });

  it("closes the sheet with its X and leaves the invoice off", async () => {
    const { screen } = await openPaymentWithReceipt();

    await fireEvent.press(invoiceSwitch(screen));
    const sheet = within(await screen.findByTestId("invoice-data-sheet"));
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar" }));

    await waitFor(() => expect(screen.queryByTestId("invoice-data-sheet")).toBeNull());
    expect(invoiceSwitch(screen)).toHaveProp("accessibilityState", { checked: false });
  });

  // Review of follow-up 294: a payment never leaves before her saved
  // invoice choice is known.
  it("waits for her saved invoice data before sending", async () => {
    const { screen } = await openPaymentWithReceipt({
      // Never answers: the read stays pending.
      read: () => new Promise<Response>(() => undefined) as unknown as Response,
    });

    expect(screen.getByRole("button", { name: "Enviar comprobante" })).toBeDisabled();
  });

  it("keeps her every-payment setting off when she saves from a payment", async () => {
    const { screen, stored } = await openPaymentWithReceipt({ saved: guzman, every: false });

    await fireEvent.press(screen.getByRole("button", { name: "Factura, NIT 78228282 · Guzman" }));
    const sheet = within(await screen.findByTestId("invoice-data-sheet"));
    await fireEvent.changeText(sheet.getByLabelText("Nombre o razón social"), "Guzman SRL");
    await fireEvent.press(sheet.getByRole("button", { name: "Usar en este pago" }));

    await waitFor(() =>
      expect(stored).toHaveBeenCalledWith({
        invoiceData: { taxId: "78228282", name: "Guzman SRL" },
        invoiceEveryPayment: false,
      }),
    );
  });

  it("says when her data could not be saved for the next payments", async () => {
    const { screen } = await openPaymentWithReceipt({
      save: () => jsonResponse({ code: "service_unavailable" }, 503),
    });

    await fireEvent.press(invoiceSwitch(screen));
    const sheet = within(await screen.findByTestId("invoice-data-sheet"));
    await fireEvent.changeText(sheet.getByLabelText("NIT o CI"), "1020304050");
    await fireEvent.changeText(sheet.getByLabelText("Nombre o razón social"), "Estudio Ana SRL");
    await fireEvent.press(sheet.getByRole("button", { name: "Usar en este pago" }));

    expect(
      await screen.findByText("No pudimos guardar tus datos. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.getByText("NIT 1020304050 · Estudio Ana SRL")).toBeOnTheScreen();
  });

  it("shows the exact amount and its steps, with her photo in the second", async () => {
    const { screen } = await openPaymentWithReceipt();

    // Follow-up 361: straight on the ground, with no card of its own.
    const hero = within(screen.getByTestId("payment-hero"));
    expect(hero.getByText("Monto exacto")).toBeOnTheScreen();
    expect(hero.getByText("Bs 560")).toBeOnTheScreen();
    expect(screen.getByText("1 · Paga con el QR del estudio")).toBeOnTheScreen();
    expect(screen.queryByText("2 · Sube tu comprobante")).toBeNull();
    expect(screen.getByText("Tu comprobante")).toBeOnTheScreen();
    // Round 2 (C10b): no loose line over «Enviar comprobante».
    expect(screen.queryByText("El estudio revisa tu pago y te avisa por la app")).toBeNull();
  });
});
