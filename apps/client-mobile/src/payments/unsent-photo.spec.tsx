import { act, cleanup, fireEvent, waitFor } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import { jsonResponse } from "../test-support";
import {
  gone,
  studio,
  openInicio,
  openPayment,
  choosePhoto,
  sheetOf,
  ended,
} from "./open-purchase-test-support";
import { forgetReceipt } from "./kept-receipt";
import { intent, payment } from "./purchase-test-support";

jest.setTimeout(30_000);

describe("the receipt photo she has not sent", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    await forgetReceipt();
  });

  it("keeps the chosen photo until she sends it, even after closing the app", async () => {
    const { fetcher } = studio();
    const first = await openInicio(fetcher);
    await openPayment(first);
    await choosePhoto(first);
    expect(first.getByText("Falta enviarlo")).toBeOnTheScreen();
    await cleanup();
    clearMobileQueryCache();

    const screen = await openInicio(fetcher);
    expect(await screen.findByText("Tu foto ya está lista.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Elegir otro plan" }));
    const sheet = await sheetOf(screen);
    expect(
      sheet.getByText(
        "Cerraremos tu compra de 8 clases. Tienes una foto sin enviar: si ya pagaste, envíala.",
      ),
    ).toBeOnTheScreen();
    await fireEvent.press(sheet.getByRole("button", { name: "Enviar comprobante" }));

    expect(await screen.findByText("Falta enviarlo")).toBeOnTheScreen();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Enviar comprobante" })).toBeEnabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));
    expect(await screen.findByText("Tu pago está en revisión")).toBeOnTheScreen();
  });

  it("forgets the photo she removes", async () => {
    const { fetcher } = studio();
    const first = await openInicio(fetcher);
    await openPayment(first);
    await choosePhoto(first);
    await fireEvent.press(first.getByRole("button", { name: "Quitar comprobante" }));
    // Follow-up 361: with no photo the button goes back to its step.
    expect(first.queryByRole("button", { name: "Enviar comprobante" })).toBeNull();
    expect(first.getByRole("button", { name: "Guardar QR" })).toBeOnTheScreen();
    await cleanup();
    clearMobileQueryCache();

    const screen = await openInicio(fetcher);
    expect(screen.queryByText("Tu foto ya está lista.")).toBeNull();
  });

  it("forgets the photo when she signs out", async () => {
    const { fetcher } = studio();
    const first = await openInicio(fetcher);
    await openPayment(first);
    await choosePhoto(first);
    await fireEvent.press(first.getByRole("button", { name: /Inicio/ }));
    await fireEvent.press(await first.findByTestId("tab-profile"));
    await fireEvent.press(await first.findByRole("button", { name: "Cerrar sesión" }));
    await fireEvent.press(first.getByTestId("logout-confirm"));
    await waitFor(() => expect(first.runtime.sessionManager.logout).toHaveBeenCalled());
    await first.findByText("Iniciar sesión");
    await cleanup();
    clearMobileQueryCache();

    const screen = await openInicio(fetcher);
    expect(screen.queryByText("Tu foto ya está lista.")).toBeNull();
  });

  it("keeps her purchase and her photo when the server fails", async () => {
    let failing = false;
    const { fetcher } = studio({
      "/api/v1/purchase-intents/current": () =>
        failing ? jsonResponse({ code: "internal_error" }, 500) : jsonResponse(intent),
    });
    const screen = await openInicio(fetcher);
    await openPayment(screen);
    await choosePhoto(screen);
    failing = true;
    await fireEvent.press(screen.getByRole("button", { name: /Inicio/ }));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 2_000)));
    expect(screen.getByTestId("home-open-purchase")).toBeOnTheScreen();
    expect(screen.queryByText(ended, { includeHiddenElements: true })).toBeNull();
    await cleanup();
    clearMobileQueryCache();
    failing = false;

    const again = await openInicio(fetcher);
    expect(await again.findByText("Tu foto ya está lista.")).toBeOnTheScreen();
  });

  it("draws the kept photo until the result covers it", async () => {
    let sent = false;
    let answerPayment = () => undefined as void;
    const paymentAnswered = new Promise<void>((resolve) => {
      answerPayment = resolve;
    });
    const { fetcher } = studio({
      "/api/v1/purchase-intents/current": () => (sent ? gone() : jsonResponse(intent)),
      "POST /api/v1/purchase-intents/intent-1/submit": () => {
        sent = true;
        return jsonResponse(payment, 201);
      },
      "/api/v1/payments/current": (() =>
        sent
          ? paymentAnswered.then(() => jsonResponse(payment))
          : jsonResponse({ code: "payment_not_found" }, 404)) as () => Response,
    });
    const first = await openInicio(fetcher);
    await openPayment(first);
    await choosePhoto(first);
    await cleanup();
    clearMobileQueryCache();

    const screen = await openInicio(fetcher);
    await openPayment(screen);
    await screen.findByText("Falta enviarlo");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Enviar comprobante" })).toBeEnabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screen.getByText("Falta enviarlo")).toBeOnTheScreen();
    await act(async () => answerPayment());
    expect(await screen.findByText("Tu pago está en revisión")).toBeOnTheScreen();
  });
});
