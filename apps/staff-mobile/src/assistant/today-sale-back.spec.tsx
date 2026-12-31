import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { boliviaCivilDate, clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher } from "../test-support";
import { assistantRoutes, expiredOverview } from "./assistant-fixtures";

jest.setTimeout(30_000);

const cashSale = {
  payment: {
    id: "payment-cash",
    method: "cash",
    state: "confirmed",
    planId: "plan-8",
    planName: "Paquete de 8 clases",
    durationDays: 30,
    durationMonths: 1,
    classAllowance: 8,
    planPriceCentavos: 56_000,
    creditAppliedCentavos: 0,
    amountDueCentavos: 56_000,
    submittedAt: new Date().toISOString(),
    decidedAt: new Date().toISOString(),
    rejectionReason: null,
    subscriptionId: "subscription-2",
  },
  subscription: {
    id: "subscription-2",
    planName: "Paquete de 8 clases",
    originalClassAllowance: 8,
    remainingClassAllowance: 8,
    startsOn: "2026-09-22",
    endsOn: "2026-10-22",
  },
};

// The day at the desk: one invoice waits, and a second one once Lucía's plan is sold.
function todayRoutes() {
  let sold = false;
  return {
    ...assistantRoutes(),
    "/api/v1/assistant/clients/client-lucia": () => jsonResponse(expiredOverview),
    "POST /api/v1/assistant/clients/client-lucia/cash-payments": () => {
      sold = true;
      return jsonResponse(cashSale, 201);
    },
    "/api/v1/staff/invoices?filter=pending": () =>
      jsonResponse({
        items: [{ paymentId: "payment-1" }, ...(sold ? [{ paymentId: "payment-cash" }] : [])],
      }),
    "/api/v1/cash-closes/today?branchId=branch-centro": () =>
      jsonResponse({
        branchId: "branch-centro",
        businessDate: boliviaCivilDate(new Date()),
        expectedCentavos: 0,
        cashPaymentCount: 0,
        close: null,
      }),
  };
}

async function openToday() {
  const screen = await render(
    <App runtime={createStaffRuntime(routeFetcher(todayRoutes()), "assistant")} />,
  );
  await waitFor(() => expect(screen.getByLabelText("Hoy en Centro")).toBeOnTheScreen());
  return screen;
}

/** Finds Lucía in the search in front and sells her a plan in cash. */
async function sellToLucia(screen: Awaited<ReturnType<typeof render>>) {
  const fields = await screen.findAllByPlaceholderText("Nombre, teléfono o correo");
  await fireEvent.changeText(fields.at(-1)!, "luc");
  await fireEvent.press(
    await screen.findByRole("button", { name: /^Ver clienta Lucía Fernández/ }),
  );
  await fireEvent.press(await screen.findByRole("button", { name: "Registrar pago" }));
  await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));
  await fireEvent.press(await screen.findByRole("radio", { name: "Efectivo" }));
  await fireEvent.press(
    await screen.findByRole("button", { name: "Confirmar Bs 560 en efectivo" }),
  );
  await waitFor(() => expect(screen.getByText("¡Pago registrado!")).toBeOnTheScreen());
}

// Review of E7: a sale started from «Hoy» ends back on Hoy, the root of that
// tab, never on a Clientas search pushed inside it over the plan just sold.
describe("Hoy after a sale", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("is where a sale started from it returns", async () => {
    const screen = await openToday();
    await sellToLucia(screen);
    // E-P06: the back link names Hoy, the tab's root, where it returns.
    expect(screen.getByRole("button", { name: "Reservar clase para Lucía" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Hoy" }));

    await waitFor(() => expect(screen.getByLabelText("Hoy en Centro")).toBeOnTheScreen());
    expect(screen.queryByLabelText("Buscar clienta")).toBeNull();
    expect(screen.queryByLabelText("Elige un plan")).toBeNull();
  });

  // Follow-up 115: what waits is read again on coming back, wherever the sale was made.
  it("counts the invoice of a sale made from Clientas", async () => {
    const screen = await openToday();
    expect(await screen.findByRole("button", { name: "Facturas por subir, 1" })).toBeOnTheScreen();

    await fireEvent.press(screen.getByTestId("tab-clients"));
    await sellToLucia(screen);
    await fireEvent.press(screen.getAllByRole("button", { name: "Volver a Clientas" }).at(-1)!);
    await fireEvent.press(await screen.findByTestId("tab-today"));

    expect(await screen.findByRole("button", { name: "Facturas por subir, 2" })).toBeOnTheScreen();
  });

  it("counts the invoice of a sale made from it", async () => {
    const screen = await openToday();
    await screen.findByRole("button", { name: "Facturas por subir, 1" });
    await sellToLucia(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Hoy" }));

    await waitFor(() => expect(screen.getByLabelText("Hoy en Centro")).toBeOnTheScreen());
    await fireEvent.changeText(screen.getByPlaceholderText("Nombre, teléfono o correo"), "");
    expect(await screen.findByRole("button", { name: "Facturas por subir, 2" })).toBeOnTheScreen();
  });
});
