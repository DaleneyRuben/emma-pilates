import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { openProfile, readRoutes } from "../profile/profile-test-support";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const guzman = { taxId: "78228282", name: "Guzman" };

const openInvoices = async (saved: typeof guzman | null, every: boolean, refuse = false) => {
  const stored = jest.fn();
  const screen = await openProfile(
    createClientRuntime(
      routeFetcher({
        ...readRoutes,
        "/api/v1/clients/current/invoices": () => jsonResponse({ items: [] }),
        "/api/v1/clients/current/invoice-data": () =>
          jsonResponse({ invoiceData: null, savedInvoiceData: saved, invoiceEveryPayment: every }),
        "PUT /api/v1/clients/current/invoice-data": (init) => {
          const body = JSON.parse(String(init?.body));
          stored(body);
          if (refuse) return jsonResponse({ code: "unexpected_error", status: 500 }, 500);
          return jsonResponse({
            savedInvoiceData: body.invoiceData,
            invoiceEveryPayment: body.invoiceEveryPayment,
          });
        },
      }),
    ),
  );
  await fireEvent.press(screen.getByRole("button", { name: "Facturas" }));
  await screen.findByTestId("invoice-profile-card");
  return { screen, stored };
};

// Follow-up 294 §3 (C17, C17e): her invoice data, saved once, heads Mis
// facturas; «Editar» changes it and «Pedir factura en cada pago».
describe("Mis facturas with saved invoice data", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("shows the saved data and the every-payment setting above «Tus facturas» (C17)", async () => {
    const { screen } = await openInvoices(guzman, true);

    const card = within(screen.getByTestId("invoice-profile-card"));
    expect(card.getByText("Datos de facturación")).toBeOnTheScreen();
    expect(card.getByText("Guzman · NIT 78228282")).toBeOnTheScreen();
    expect(card.getByText("Factura en cada pago")).toBeOnTheScreen();
    expect(card.getByRole("button", { name: "Editar" })).toBeOnTheScreen();
    expect(screen.getByRole("header", { name: "Tus facturas" })).toBeOnTheScreen();
  });

  it("edits and saves the data and the setting from the sheet (C17e)", async () => {
    const { screen, stored } = await openInvoices(guzman, true);

    await fireEvent.press(screen.getByRole("button", { name: "Editar" }));
    const sheet = within(await screen.findByTestId("invoice-data-sheet"));
    expect(sheet.getByText("Datos de facturación")).toBeOnTheScreen();
    expect(sheet.getByLabelText("NIT o CI")).toHaveProp("value", "78228282");
    expect(sheet.getByLabelText("Nombre o razón social")).toHaveProp("value", "Guzman");
    expect(sheet.getByRole("switch", { name: "Pedir factura en cada pago" })).toHaveProp(
      "accessibilityState",
      { checked: true },
    );

    await fireEvent.changeText(sheet.getByLabelText("Nombre o razón social"), "Guzman SRL");
    await fireEvent.press(sheet.getByRole("switch", { name: "Pedir factura en cada pago" }));
    await fireEvent.press(sheet.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(stored).toHaveBeenCalledWith({
        invoiceData: { taxId: "78228282", name: "Guzman SRL" },
        invoiceEveryPayment: false,
      }),
    );
    await waitFor(() => expect(screen.queryByTestId("invoice-data-sheet")).toBeNull());
  });

  it("asks for the data before an invoice on every payment", async () => {
    const { screen, stored } = await openInvoices(null, false);

    expect(
      within(screen.getByTestId("invoice-profile-card")).queryByText("Factura en cada pago"),
    ).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Editar" }));
    const sheet = within(await screen.findByTestId("invoice-data-sheet"));
    await fireEvent.press(sheet.getByRole("switch", { name: "Pedir factura en cada pago" }));

    expect(sheet.getByRole("button", { name: "Guardar" })).toBeDisabled();
    // C17e3: the reason is the disabled button's label (P0A), with no full stop.
    expect(sheet.getByText("Completa el NIT o CI")).toBeOnTheScreen();
    expect(stored).not.toHaveBeenCalled();
  });

  // C17h (1-88): the failure was written on the card, hidden by the open sheet.
  it("closes the sheet on a failed save, says so on the card and keeps what she typed", async () => {
    const { screen } = await openInvoices(guzman, false, true);
    await fireEvent.press(screen.getByRole("button", { name: "Editar" }));
    const sheet = within(await screen.findByTestId("invoice-data-sheet"));
    await fireEvent.changeText(sheet.getByLabelText("Nombre o razón social"), "Guzman SRL");
    await fireEvent.press(sheet.getByRole("button", { name: "Guardar" }));

    const card = within(screen.getByTestId("invoice-profile-card"));
    expect(
      await card.findByText("No pudimos guardar tus datos. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("invoice-data-sheet")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Editar" }));
    const again = within(await screen.findByTestId("invoice-data-sheet"));
    expect(again.getByLabelText("Nombre o razón social")).toHaveProp("value", "Guzman SRL");
  });
});
