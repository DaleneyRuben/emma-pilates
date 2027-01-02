import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, formatStartTime } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, routeFetcher, studioRules } from "../test-support";
import { saleMistakeState } from "../test-support/usability-fixtures";
import {
  assistant,
  assistantRoutes,
  expiredOverview,
  lucia,
  openLucia,
} from "./assistant-fixtures";
import { clientSale } from "./client-sales-fixtures";

jest.setTimeout(30_000);

jest.mock("./load-receipt-upload", () => ({
  loadReceiptUpload: async () => ({
    chooseTransferReceipt: async () => ({ imageAssetId: "asset-1" }),
  }),
}));

const png = () =>
  new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "Content-Type": "image/png" } });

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

const saleRoutes = (extra: Parameters<typeof routeFetcher>[0] = {}) => ({
  ...assistantRoutes(),
  "/api/v1/assistant/clients/client-lucia": () => jsonResponse(expiredOverview),
  "/api/v1/transfer-instructions/qr": png,
  "POST /api/v1/assistant/clients/client-lucia/cash-payments": () => jsonResponse(cashSale, 201),
  "POST /api/v1/assistant/clients/client-lucia/transfer-payments": () =>
    jsonResponse({ id: "payment-qr", state: "pending" }, 201),
  "/api/v1/assistant/payments/payment-cash/mistake-report": () => jsonResponse(saleMistakeState()),
  "/api/v1/assistant/payments/payment-qr/mistake-report": () => jsonResponse(saleMistakeState()),
  ...extra,
});

type Screen = Awaited<ReturnType<typeof openLucia>>;

async function sellEightClasses(screen: Screen, method: "cash" | "qr") {
  await fireEvent.press(screen.getByRole("button", { name: "Registrar pago" }));
  await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));
  await waitFor(() => expect(screen.getByLabelText("Registrar pago")).toBeOnTheScreen());
  if (method === "cash") {
    await fireEvent.press(screen.getByRole("radio", { name: "Efectivo" }));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 560 en efectivo" }));
    await waitFor(() => expect(screen.getByText("¡Pago registrado!")).toBeOnTheScreen());
    // R16: the Plan's whole name, and no line between the facts.
    const facts = within(screen.getByTestId("payment-done-rows"));
    expect(facts.getByText("Paquete de 8 clases")).toHaveStyle({ fontSize: 16 });
    expect(facts.queryByTestId("row-card-hairline")).toBeNull();
    return;
  }
  await fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));
  await fireEvent.press(screen.getByRole("button", { name: "Fotografiar comprobante" }));
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" })).toBeEnabled(),
  );
  await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 560 por QR" }));
}

describe("the sale result (E-P06, E-P07)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("says a first Plan sold before the opening is scheduled, with its day, in cash and by QR", async () => {
    const beforeOpening = {
      "/api/v1/studio-rules": () =>
        jsonResponse({ ...studioRules, openingDate: "2099-12-07", bookingOpen: false }),
    };
    const inCash = await openLucia(saleRoutes(beforeOpening));
    await sellEightClasses(inCash, "cash");
    expect(inCash.getByText("El plan de Lucía queda programado.")).toBeOnTheScreen();
    expect(inCash.queryByText(/ya está activo/)).toBeNull();
    // Nobody books before the studio opens booking.
    expect(inCash.queryByRole("button", { name: "Reservar clase para Lucía" })).toBeNull();
    expect(inCash.getByRole("button", { name: "Listo" })).toBeOnTheScreen();
    expect(inCash.getByText("lun 7 dic")).toBeOnTheScreen();
    await cleanup();
    clearMobileQueryCache();

    const byQr = await openLucia(saleRoutes(beforeOpening));
    await sellEightClasses(byQr, "qr");
    expect(
      await byQr.findByText("Administración confirma el pago y programa el plan."),
    ).toBeOnTheScreen();
    expect(byQr.getByText("lun 7 dic")).toBeOnTheScreen();
  });

  it("says the cash Plan is active and books a class for her from «Reservar clase para Lucía»", async () => {
    const screen = await openLucia(saleRoutes());
    await sellEightClasses(screen, "cash");

    expect(screen.getByText("El plan de Lucía ya está activo.")).toBeOnTheScreen();
    expect(screen.queryByText(/entró en la caja/)).toBeNull();
    expect(screen.getByRole("button", { name: "¿Te equivocaste? Avisar a administración" }));
    expect(screen.queryByText(/^Volver a/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Reservar clase para Lucía" }));
    await waitFor(() => expect(screen.getByLabelText("Reservar una clase")).toBeOnTheScreen());
    expect(screen.queryByText("¡Pago registrado!")).toBeNull();
    // Back from the class list lands on her file, not on the spent sale.
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Lucía Fernández" }));
    await waitFor(() => expect(screen.getByLabelText("Lucía Fernández")).toBeOnTheScreen());
    expect(screen.queryByLabelText("Elige un plan")).toBeNull();
    expect(screen.queryByText("¡Pago registrado!")).toBeNull();
  });

  // Audit 2-90: as on her file, no days to book until her Plan's first class can be.
  it("ends with «Listo» when the Plan starts too far ahead to book", async () => {
    let sold = false;
    const screen = await openLucia(
      saleRoutes({
        "/api/v1/assistant/clients/client-lucia": () =>
          jsonResponse(
            sold
              ? {
                  ...expiredOverview,
                  subscription: {
                    status: "active",
                    startsLater: true,
                    subscription: {
                      ...cashSale.subscription,
                      startsOn: "2099-12-01",
                      endsOn: "2099-12-30",
                    },
                  },
                }
              : expiredOverview,
          ),
        "POST /api/v1/assistant/clients/client-lucia/cash-payments": () => {
          sold = true;
          return jsonResponse(
            { ...cashSale, payment: { ...cashSale.payment, startsOn: "2099-12-01" } },
            201,
          );
        },
      }),
    );
    await sellEightClasses(screen, "cash");

    expect(await screen.findByRole("button", { name: "Listo" })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Reservar clase para Lucía" })).toBeNull();
  });

  it("ends a QR sale with «Listo», back to Clientas, without the «Estado» row", async () => {
    const screen = await openLucia(saleRoutes());
    await sellEightClasses(screen, "qr");

    await waitFor(() => expect(screen.getByText("Comprobante enviado")).toBeOnTheScreen());
    expect(
      screen.getByText("Lucía podrá reservar cuando administración confirme el pago."),
    ).toBeOnTheScreen();
    expect(screen.queryByText("Estado")).toBeNull();
    expect(screen.queryByText("En revisión")).toBeNull();
    expect(screen.getByRole("button", { name: "¿Te equivocaste? Avisar a administración" }));

    await fireEvent.press(screen.getByRole("button", { name: "Listo" }));
    await waitFor(() => expect(screen.getByLabelText("Buscar clienta")).toBeOnTheScreen());
    expect(screen.queryByText("Comprobante enviado")).toBeNull();
  });
});

// Tester BUG5: back on her ficha after the sale, «Ventas» lists it without reopening her.
describe("her ficha after a sale", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  const soldRoutes = () => {
    let sold = false;
    return saleRoutes({
      "POST /api/v1/assistant/clients/client-lucia/cash-payments": () => {
        sold = true;
        return jsonResponse(cashSale, 201);
      },
      "/api/v1/assistant/clients/client-lucia/sales": () =>
        jsonResponse({ items: sold ? [clientSale({ planName: "Paquete de 8 clases" })] : [] }),
    });
  };

  it("lists a cash sale on «Ventas»", async () => {
    const screen = await openLucia(soldRoutes());
    await waitFor(() => expect(screen.getByTestId("client-plan-card")).toBeOnTheScreen());
    expect(screen.queryByTestId("client-sales")).toBeNull();
    await sellEightClasses(screen, "cash");

    await fireEvent.press(screen.getByRole("button", { name: "Reservar clase para Lucía" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Volver a Lucía Fernández" }));
    const card = within(await screen.findByTestId("client-sales"));
    expect(card.getByText("Paquete de 8 clases")).toBeOnTheScreen();
  });
});

describe("«¿Te equivocaste?» on the sale result (E-P08, E-P08a)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("sends what happened to administración and shows when she told them", async () => {
    const reported = jest.fn();
    const reportedAt = new Date().toISOString();
    const screen = await openLucia(
      saleRoutes({
        "PUT /api/v1/assistant/payments/payment-cash/mistake-report": (init) => {
          reported(JSON.parse(String(init?.body)));
          return jsonResponse({
            reason: "Cobré el plan de 8 clases y era el de 4.",
            reportedAt,
            soldByName: assistant.name,
            reportedByName: assistant.name,
          });
        },
      }),
    );
    await sellEightClasses(screen, "cash");

    await fireEvent.press(
      screen.getByRole("button", { name: "¿Te equivocaste? Avisar a administración" }),
    );
    const sheet = await screen.findByTestId("sale-mistake-sheet");
    expect(within(sheet).getByText("¿Te equivocaste en esta venta?")).toBeOnTheScreen();
    // E-P08: the line under the question is body copy, 15 pt, as on the ficha.
    expect(
      within(sheet).getByText("Administración la revisa y la anula si hace falta."),
    ).toHaveStyle({ fontSize: 16 });
    const send = within(sheet).getByTestId("sale-mistake-send");
    expect(send).toBeDisabled();

    await fireEvent.changeText(
      within(sheet).getByLabelText("¿Qué pasó?"),
      "  Cobré el plan de 8 clases y era el de 4. ",
    );
    expect(send).toBeEnabled();
    await fireEvent.press(send);

    await waitFor(() => expect(screen.getByText("Avisamos a administración")).toBeOnTheScreen());
    expect(reported).toHaveBeenCalledWith({ reason: "Cobré el plan de 8 clases y era el de 4." });
    expect(screen.queryByTestId("sale-mistake-sheet")).toBeNull();
    expect(
      screen.getByText(`Avisaste a administración hoy, ${formatStartTime(reportedAt)}`),
    ).toBeOnTheScreen();
    expect(screen.getByText("«Cobré el plan de 8 clases y era el de 4.»")).toBeOnTheScreen();
    expect(
      screen.queryByRole("button", { name: "¿Te equivocaste? Avisar a administración" }),
    ).toBeNull();
  });

  it("keeps the sheet open with a notice when sending fails", async () => {
    const screen = await openLucia(
      saleRoutes({
        "PUT /api/v1/assistant/payments/payment-cash/mistake-report": () =>
          jsonResponse({ code: "server_error", status: 500 }, 500),
      }),
    );
    await sellEightClasses(screen, "cash");

    await fireEvent.press(
      screen.getByRole("button", { name: "¿Te equivocaste? Avisar a administración" }),
    );
    const sheet = await screen.findByTestId("sale-mistake-sheet");
    await fireEvent.changeText(within(sheet).getByLabelText("¿Qué pasó?"), "Era otro plan.");
    await fireEvent.press(within(sheet).getByTestId("sale-mistake-send"));

    await waitFor(() =>
      expect(
        screen.getByText("No pudimos avisar a administración. Inténtalo de nuevo."),
      ).toBeOnTheScreen(),
    );
    expect(screen.getByTestId("sale-mistake-sheet")).toBeOnTheScreen();
  });

  it("shows an earlier report instead of the row", async () => {
    const reportedAt = new Date().toISOString();
    const screen = await openLucia(
      saleRoutes({
        "/api/v1/assistant/payments/payment-cash/mistake-report": () =>
          jsonResponse(saleMistakeState({ reason: "Era otro plan.", reportedAt })),
      }),
    );
    await sellEightClasses(screen, "cash");

    await waitFor(() =>
      expect(
        screen.getByText(`Avisaste a administración hoy, ${formatStartTime(reportedAt)}`),
      ).toBeOnTheScreen(),
    );
    expect(
      screen.queryByRole("button", { name: "¿Te equivocaste? Avisar a administración" }),
    ).toBeNull();
  });
});

const paola = {
  id: "staff-paola",
  name: "Paola Mendoza",
  email: "paola@example.com",
  phone: null,
  role: "administrator",
  branches: [{ id: "branch-centro", name: "Centro" }],
  photo: null,
};

// E-D42: the Administrator's own QR sale waits for her, so she confirms it now.
describe("the Administrator's QR sale result (E-D42)", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("reads «Comprobante guardado» and opens Revisar pago from «Confirmar ahora»", async () => {
    const routes = saleRoutes({ "/api/v1/staff-members/current": () => jsonResponse(paola) });
    const screen = await render(
      <App runtime={createStaffRuntime(routeFetcher(routes), "administrator")} />,
    );
    await fireEvent.press(await screen.findByTestId("tab-clients", {}, { timeout: 10_000 }));
    await fireEvent.changeText(
      await screen.findByPlaceholderText("Nombre, teléfono o correo"),
      "luc",
    );
    await fireEvent.press(
      await screen.findByRole("button", { name: new RegExp(`^Ver clienta ${lucia.name}`) }),
    );
    await waitFor(() => expect(screen.getByLabelText(lucia.name)).toBeOnTheScreen());
    await sellEightClasses(screen, "qr");

    await waitFor(() => expect(screen.getByText("Comprobante guardado")).toBeOnTheScreen());
    expect(screen.getByText("Confirma el pago para que Lucía pueda reservar.")).toBeOnTheScreen();
    expect(screen.getByText("Estado")).toBeOnTheScreen();
    expect(screen.getByText("Por revisar")).toBeOnTheScreen();
    expect(screen.queryByText(/¿Te equivocaste\?/)).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Confirmar ahora" }));
    await waitFor(() => expect(screen.queryByText("Comprobante guardado")).toBeNull());
    expect(await screen.findByText(/^Revisar pago/)).toBeOnTheScreen();
  });
});
