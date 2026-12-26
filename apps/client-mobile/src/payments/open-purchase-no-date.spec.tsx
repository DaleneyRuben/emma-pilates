import { cleanup, fireEvent, render, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createClientRuntime, jsonResponse, studioRules } from "../test-support";
import { forgetReceipt } from "./kept-receipt";
import {
  choosePhoto,
  ended,
  gone,
  openInicio,
  openPayment,
  sheetOf,
  studio,
} from "./open-purchase-test-support";
import { intent, payment } from "./purchase-test-support";

jest.setTimeout(30_000);

const noDate = {
  "/api/v1/studio-rules": () =>
    jsonResponse({ ...studioRules, openingDate: null, bookingOpen: false }),
  "POST /api/v1/purchase-intents": () => jsonResponse({ code: "opening_date_not_set" }, 409),
};
const soonTitle = "Muy pronto abrimos Emma Pilates Studio";
type Screen = Awaited<ReturnType<typeof render>>;

const openMiPlan = async (screen: Screen) => {
  await fireEvent.press(screen.getByRole("tab", { name: /^Perfil$/ }));
  await fireEvent.press(await screen.findByRole("button", { name: /^Plan actual/ }));
};

// Owner, 2026-12-26: she may have paid before the date was taken away.
describe("a purchase started before the opening date was taken away", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    await forgetReceipt();
  });

  it("leads Inicio to its QR, and its receipt is sent", async () => {
    const screen = await openInicio(studio(noDate).fetcher);
    expect(screen.getByTestId("home-open-purchase")).toBeOnTheScreen();

    await openPayment(screen);
    expect(await screen.findByTestId("payment-qr")).toBeOnTheScreen();
    await choosePhoto(screen);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Enviar comprobante" })).toBeEnabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));

    expect(await screen.findByText("Tu pago está en revisión")).toBeOnTheScreen();
  });

  it("opens from Mi plan too, where «Muy pronto» would be", async () => {
    const screen = await openInicio(studio(noDate).fetcher);
    await openMiPlan(screen);
    expect(screen.queryByText("Los planes llegan muy pronto.")).toBeNull();
    await fireEvent.press(await screen.findByRole("button", { name: "Comprar un plan" }));

    expect(await screen.findByText("Monto exacto")).toBeOnTheScreen();
  });

  it("opens from a rejected payment she had started to send again", async () => {
    const screen = await openInicio(
      studio({
        ...noDate,
        "/api/v1/payments/current": () =>
          jsonResponse({ ...payment, state: "rejected", rejectionReason: "No se lee." }),
      }).fetcher,
    );
    await fireEvent.press(await screen.findByRole("button", { name: "Subir otro comprobante" }));

    expect(await screen.findByText("Monto exacto")).toBeOnTheScreen();
  });

  it("gives way to «Muy pronto» once its time is over", async () => {
    let over = false;
    const screen = await openInicio(
      studio({
        ...noDate,
        "/api/v1/purchase-intents/current": () => (over ? gone() : jsonResponse(intent)),
        "/api/v1/payments/current": () => jsonResponse({ code: "payment_not_found" }, 404),
        "POST /api/v1/purchase-intents/intent-1/submit": () => {
          over = true;
          return jsonResponse({ code: "purchase_intent_expired" }, 409);
        },
      }).fetcher,
    );
    await openPayment(screen);
    await choosePhoto(screen);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Enviar comprobante" })).toBeEnabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));
    expect(await screen.findByText(ended)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Elegir un plan" }));

    expect(await screen.findByRole("header", { name: soonTitle })).toBeOnTheScreen();
  });

  it.each(["Inicio", "Pago"])(
    "gives way to «Muy pronto» when she closes it from %s",
    async (from) => {
      const screen = await openInicio(studio(noDate).fetcher);
      if (from === "Pago") await openPayment(screen);
      await fireEvent.press(screen.getByRole("button", { name: "Elegir otro plan" }));
      const sheet = await sheetOf(screen);
      await fireEvent.press(sheet.getByRole("button", { name: "Cerrar y elegir otro plan" }));

      expect(await screen.findByRole("header", { name: soonTitle })).toBeOnTheScreen();
      expect(screen.queryByText("Monto exacto")).toBeNull();
    },
  );

  // Unread, «Muy pronto» would hide a purchase she may still finish.
  it("asks to try again when her purchase cannot be read", async () => {
    let broken = true;
    const { fetcher } = studio({
      ...noDate,
      "/api/v1/purchase-intents/current": () =>
        broken ? jsonResponse({}, 500) : jsonResponse(intent),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    expect(
      await screen.findByText("No pudimos cargar tu inicio.", undefined, { timeout: 10_000 }),
    ).toBeOnTheScreen();
    await openMiPlan(screen);
    await fireEvent.press(
      await screen.findByRole("button", { name: "Ver lo que viene" }, { timeout: 5_000 }),
    );
    expect(
      await screen.findByText("No pudimos cargar los planes.", undefined, { timeout: 5_000 }),
    ).toBeOnTheScreen();
    broken = false;
    await fireEvent.press(screen.getAllByRole("button", { name: "Reintentar" }).at(-1)!);

    expect(await screen.findByText("Monto exacto")).toBeOnTheScreen();
  });

  it("opens from Mi plan with a date and every Plan hidden", async () => {
    const screen = await openInicio(
      studio({
        "/api/v1/plans": () => jsonResponse([]),
        "/api/v1/studio-rules": () =>
          jsonResponse({ ...studioRules, plansFromPriceCentavos: null }),
      }).fetcher,
    );
    await openMiPlan(screen);
    await fireEvent.press(await screen.findByRole("button", { name: "Comprar un plan" }));

    expect(await screen.findByText("Monto exacto")).toBeOnTheScreen();
  });

  it("never reopens the one she closed, though it is still read as open", async () => {
    const screen = await openInicio(
      studio({ ...noDate, "/api/v1/purchase-intents/current": () => jsonResponse(intent) }).fetcher,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Elegir otro plan" }));
    const sheet = await sheetOf(screen);
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar y elegir otro plan" }));
    expect(await screen.findByText("Compra cerrada.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar aviso" }));

    await waitFor(() => expect(screen.queryByText("Compra cerrada.")).toBeNull());
    expect(screen.getByRole("header", { name: soonTitle })).toBeOnTheScreen();
    expect(screen.queryByText("Monto exacto")).toBeNull();
  });
});
