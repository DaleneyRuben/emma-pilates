import { cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import { assistantRoutes, expiredOverview, openLucia } from "./assistant-fixtures";

jest.setTimeout(20_000);

const company = { taxId: "1020304050", name: "Estudio Ana SRL" };

const cashResult = {
  payment: {
    id: "payment-cash",
    method: "cash",
    state: "confirmed",
    planId: "plan-8",
    planName: "Paquete de 8 clases",
    durationMonths: 1,
    classAllowance: 8,
    planPriceCentavos: 56_000,
    creditAppliedCentavos: 6_000,
    amountDueCentavos: 50_000,
    submittedAt: "2026-09-22T20:00:00.000Z",
    decidedAt: "2026-09-22T20:00:00.000Z",
    rejectionReason: null,
    subscriptionId: "subscription-2",
  },
  subscription: null,
};

async function openConfirmation(prefill: typeof company | null) {
  const paid = jest.fn();
  const screen = await openLucia({
    ...assistantRoutes(),
    "/api/v1/assistant/clients/client-lucia": () => jsonResponse(expiredOverview),
    "/api/v1/assistant/clients/client-lucia/invoice-data": () =>
      jsonResponse({ invoiceData: prefill }),
    "POST /api/v1/assistant/clients/client-lucia/cash-payments": (init) => {
      paid(JSON.parse(String(init?.body)));
      return jsonResponse(cashResult, 201);
    },
  });
  await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
  await waitFor(() => {
    expect(screen.getByRole("button", { name: /^Paquete de 8 clases,/ })).toBeOnTheScreen();
  });
  await fireEvent.press(screen.getByRole("button", { name: /^Paquete de 8 clases,/ }));
  await waitFor(() => {
    expect(screen.getByRole("switch", { name: "Pide factura" })).toBeOnTheScreen();
  });
  return { screen, paid };
}

// PAY-007, design follow-up 146: `S10` takes the invoice data with the cash.
describe("Cash payment invoice data", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("prefills the Client's last sale and records it with the cash", async () => {
    const { screen, paid } = await openConfirmation(company);

    await waitFor(() => {
      expect(screen.getByLabelText("NIT o CI")).toHaveProp("value", "1020304050");
    });
    expect(screen.getByRole("switch", { name: "Pide factura" })).toBeChecked();
    expect(screen.getByLabelText("Nombre o razón social")).toHaveProp("value", "Estudio Ana SRL");
    // E-P03: the prefilled note is one short sentence.
    expect(screen.getByText("Datos de su última compra.")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("radio", { name: "Efectivo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 560 en efectivo" }));

    await waitFor(() => {
      expect(screen.getByText("¡Pago registrado!")).toBeOnTheScreen();
    });
    expect(paid).toHaveBeenCalledWith({
      planId: "plan-8",
      branchId: "branch-centro",
      startsOn: "2026-10-08",
      expectedAmountCentavos: 56_000,
      invoiceData: company,
    });
  });

  it("records «Sin factura» when the Client has no earlier invoice data", async () => {
    const { screen, paid } = await openConfirmation(null);

    // Staff pick E3 C: «Pide factura» is off, without an invoice by default.
    expect(screen.getByRole("switch", { name: "Pide factura" })).not.toBeChecked();
    expect(screen.queryByLabelText("NIT o CI")).toBeNull();

    await fireEvent.press(screen.getByRole("radio", { name: "Efectivo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 560 en efectivo" }));

    await waitFor(() => {
      expect(paid).toHaveBeenCalledWith({
        planId: "plan-8",
        branchId: "branch-centro",
        startsOn: "2026-10-08",
        expectedAmountCentavos: 56_000,
        invoiceData: null,
      });
    });
  });

  it("waits for the NIT or CI and the name once «Pide factura» is on", async () => {
    const { screen, paid } = await openConfirmation(null);

    await fireEvent.press(await screen.findByRole("radio", { name: "Efectivo" }));
    await fireEvent.press(screen.getByRole("switch", { name: "Pide factura" }));

    expect(screen.getByRole("button", { name: "Confirmar Bs 560 en efectivo" })).toBeDisabled();
    expect(paid).not.toHaveBeenCalled();
  });
});
