import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { onlineManager } from "@tanstack/react-query";
import { Linking } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse } from "../test-support";
import {
  gone,
  closePath,
  biggerPlan,
  branch,
  activeSubscription,
  studio,
  openInicio,
  openPayment,
  choosePhoto,
  sheetOf,
  ended,
} from "./open-purchase-test-support";
import { intent, payment } from "./purchase-test-support";

jest.setTimeout(30_000);
jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

describe("a purchase the Client did not finish", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    onlineManager.setOnline(true);
    jest.mocked(Linking.openURL).mockClear();
  });

  it("leads Inicio with its deadline and takes her back to it", async () => {
    const screen = await openInicio(studio().fetcher);

    const card = within(screen.getByTestId("home-open-purchase"));
    expect(card.getByText("Te falta enviar tu comprobante")).toBeOnTheScreen();
    expect(card.getByText("Paquete de 8 clases")).toBeOnTheScreen();
    expect(card.getByText("Tienes hasta mañana a las 10:00.")).toBeOnTheScreen();
    expect(card.getByText("Bs 560")).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: "Comprar un plan" })).toBeNull();
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeDisabled();

    await openPayment(screen);
    expect(screen.getByText("Envíalo hasta mañana a las 10:00")).toBeOnTheScreen();
  });

  it("only links to a renewal's payment, whose solid button stays booking", async () => {
    const { fetcher } = studio({
      "/api/v1/clients/current/subscription": () => jsonResponse(activeSubscription),
    });
    const screen = await openInicio(fetcher);

    expect(screen.queryByRole("button", { name: "Elegir otro plan" })).toBeNull();
    expect(screen.getByRole("button", { name: "Reservar una clase" })).toBeEnabled();
    await fireEvent.press(screen.getByRole("link", { name: "Enviar comprobante" }));
    expect(await screen.findByText("Pago por transferencia")).toBeOnTheScreen();
  });

  it.each(["Inicio", "Pago"])("closes it from %s to choose another Plan", async (from) => {
    const { closed, fetcher } = studio();
    const screen = await openInicio(fetcher);
    if (from === "Pago") await openPayment(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Elegir otro plan" }));

    const sheet = await sheetOf(screen);
    expect(
      sheet.getByText(
        "Cerraremos tu compra de 8 clases. Si ya pagaste, no la cierres: envía tu comprobante.",
      ),
    ).toBeOnTheScreen();
    expect(sheet.queryByRole("button", { name: "Enviar comprobante" })).toBeNull();
    expect(closed()).toBe(0);
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar y elegir otro plan" }));

    expect(await screen.findByText("Compra cerrada.")).toBeOnTheScreen();
    expect(screen.getByText("Elige tu plan")).toBeOnTheScreen();
    expect(closed()).toBe(1);
    expect(screen.queryByText(ended, { includeHiddenElements: true })).toBeNull();
    expect(screen.queryByTestId("change-plan-sheet")).toBeNull();
  });

  it("keeps the question when closing fails", async () => {
    const { fetcher } = studio({
      [closePath]: () => jsonResponse({ code: "internal_error" }, 500),
    });
    const screen = await openInicio(fetcher);
    await fireEvent.press(screen.getByRole("button", { name: "Elegir otro plan" }));
    const sheet = await sheetOf(screen);
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar y elegir otro plan" }));

    expect(
      await screen.findByText("No pudimos cerrar tu compra. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cerrar y elegir otro plan" })).toBeEnabled();
  });

  it("does not close one whose receipt was sent from another phone", async () => {
    const { fetcher } = studio({
      [closePath]: () => jsonResponse({ code: "purchase_intent_not_open" }, 409),
      "/api/v1/payments/current": () => jsonResponse(payment),
    });
    const screen = await render(<App runtime={createClientRuntime(fetcher)} />);
    // Inicio shows the payment in review first; the purchase it still knows is on Pago.
    await screen.findByRole("link", { name: "Ver estado del pago" });
    expect(screen.queryByTestId("home-open-purchase")).toBeNull();
  });

  it("says that the receipt was already sent and opens its payment", async () => {
    let sent = false;
    const { fetcher } = studio({
      [closePath]: () => {
        sent = true;
        return jsonResponse({ code: "purchase_intent_not_open" }, 409);
      },
      "/api/v1/payments/current": () =>
        sent ? jsonResponse(payment) : jsonResponse({ code: "payment_not_found" }, 404),
    });
    const screen = await openInicio(fetcher);
    await openPayment(screen);
    await fireEvent.press(screen.getByRole("button", { name: "Elegir otro plan" }));
    const sheet = await sheetOf(screen);
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrar y elegir otro plan" }));

    expect(await screen.findByText("Ya enviaste tu comprobante")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Ver estado del pago" }));
    expect(await screen.findByText("Tu pago está en revisión")).toBeOnTheScreen();
  });

  it("hides «Elegir otro plan» on the payment without a connection", async () => {
    const screen = await openInicio(studio().fetcher);
    await openPayment(screen);
    expect(screen.getByRole("button", { name: "Elegir otro plan" })).toBeOnTheScreen();
    await act(async () => onlineManager.setOnline(false));

    expect(screen.queryByRole("button", { name: "Elegir otro plan" })).toBeNull();
  });

  it("says when its time is over, and writes to the studio for who already paid", async () => {
    let over = false;
    const { fetcher } = studio({
      "/api/v1/branches": () => jsonResponse([branch(["+591 70000001"])]),
      "/api/v1/purchase-intents/current": () => (over ? gone() : jsonResponse(intent)),
      "POST /api/v1/purchase-intents/intent-1/submit": () => {
        over = true;
        return jsonResponse({ code: "purchase_intent_expired" }, 409);
      },
      "/api/v1/payments/current": () => jsonResponse({ code: "payment_not_found" }, 404),
    });
    const screen = await openInicio(fetcher);
    await openPayment(screen);
    await choosePhoto(screen);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Enviar comprobante" })).toBeEnabled(),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Enviar comprobante" }));

    expect(await screen.findByText(ended)).toBeOnTheScreen();
    expect(screen.getByText("Si ya pagaste, escríbenos y lo resolvemos.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Escríbenos por WhatsApp" }));
    expect(Linking.openURL).toHaveBeenCalledWith(
      expect.stringMatching(/^https:\/\/wa\.me\/59170000001\?text=Hola%2C%20soy%20Mariana/),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Elegir un plan" }));
    expect(await screen.findByText("Elige tu plan")).toBeOnTheScreen();
  });

  it("ends by itself at its deadline while she looks at it", async () => {
    const expiresAt = Date.now() + 1_500;
    let reads = 0;
    const { fetcher } = studio({
      "/api/v1/purchase-intents/current": () => {
        reads += 1;
        return reads > 3
          ? gone()
          : jsonResponse({ ...intent, expiresAt: new Date(expiresAt).toISOString() });
      },
    });
    const screen = await openInicio(fetcher);
    await openPayment(screen);
    reads = 3;

    expect(await screen.findByText(ended, undefined, { timeout: 5_000 })).toBeOnTheScreen();
  });

  it("asks before leaving it for another Plan, then goes on with that one", async () => {
    const created: unknown[] = [];
    let closedFirst = false;
    const second = { ...intent, id: "intent-2", planId: "plan-12", planName: biggerPlan.name };
    const { fetcher } = studio({
      "/api/v1/purchase-intents/current": () => jsonResponse(closedFirst ? second : intent),
      [closePath]: () => {
        closedFirst = true;
        return new Response(null, { status: 204 });
      },
      "/api/v1/clients/current/subscription": () => jsonResponse(activeSubscription),
      "POST /api/v1/purchase-intents": (init) => {
        created.push(JSON.parse(String(init?.body)));
        return closedFirst
          ? jsonResponse(second, 201)
          : jsonResponse({ code: "purchase_intent_open_exists" }, 409);
      },
    });
    const screen = await openInicio(fetcher);
    await fireEvent.press(screen.getByTestId("home-plan-card"));
    await fireEvent.press(await screen.findByRole("button", { name: "Renovar mi plan" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 12 clases,/ }));
    await fireEvent.press(await screen.findByTestId("plan-continue-to-payment"));

    const sheet = await sheetOf(screen);
    expect(sheet.getByText("Tienes otra compra abierta")).toBeOnTheScreen();
    expect(
      sheet.getByText(
        "Tu compra de 8 clases sigue abierta hasta mañana a las 10:00. Si ya pagaste, envía ese comprobante.",
      ),
    ).toBeOnTheScreen();
    expect(sheet.getByRole("button", { name: "Enviar ese comprobante" })).toBeOnTheScreen();
    // iOS presents one sheet at a time: a changed price would open the next.
    const modal = screen.getByTestId("change-plan-sheet-modal");
    const dismissed = modal.props.onDismiss as () => void;
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrarla y elegir este plan" }));
    await waitFor(() => expect(screen.queryByText("Tienes otra compra abierta")).toBeNull());
    expect(created).toHaveLength(1);
    await act(async () => dismissed());

    expect(await screen.findByText("Pago por transferencia")).toBeOnTheScreen();
    expect(screen.getByText(/^Plan Paquete de 12 clases/)).toBeOnTheScreen();
    expect(created).toHaveLength(2);
    expect(created[1]).toEqual(created[0]);
  });

  it("opens the result from an old notice whose receipt was already sent", async () => {
    const { fetcher } = studio({
      "/api/v1/purchase-intents/current": gone,
      "/api/v1/payments/current": () =>
        jsonResponse({ ...payment, purchaseIntentId: "intent-1", state: "confirmed" }),
      "/api/v1/notifications?limit=50": () =>
        jsonResponse({
          hasMore: false,
          items: [
            {
              category: "reminder",
              createdAt: "2026-10-08T13:00:00.000Z",
              destinationId: "intent-1",
              destinationType: "payment",
              id: "n1",
              message: "Si ya pagaste, envía tu comprobante antes de las 18:20.",
              readAt: null,
              title: "Te falta un paso",
              type: "purchase_unfinished",
            },
          ],
          nextCursor: null,
        }),
    });
    const screen = await openInicio(fetcher);
    await fireEvent.press(screen.getByRole("button", { name: /^Notificaciones/ }));
    await fireEvent.press(await screen.findByText("Enviar comprobante"));

    expect(await screen.findByText(/Tu plan está activo|Pago confirmado/)).toBeOnTheScreen();
    expect(screen.queryByText(ended)).toBeNull();
  });

  it("opens a purchase just made though it cannot be read again yet", async () => {
    let made = false;
    const { fetcher } = studio({
      "/api/v1/purchase-intents/current": () => {
        if (made) throw new TypeError("Network request failed");
        return gone();
      },
      "/api/v1/payments/current": () => jsonResponse({ code: "payment_not_found" }, 404),
      "POST /api/v1/purchase-intents": () => {
        made = true;
        return jsonResponse(intent, 201);
      },
    });
    const screen = await openInicio(fetcher);
    await fireEvent.press(screen.getByRole("button", { name: "Comprar un plan" }));
    await fireEvent.press(await screen.findByRole("button", { name: /^Paquete de 8 clases,/ }));
    await fireEvent.press(await screen.findByTestId("plan-continue-to-payment"));

    expect(await screen.findByText("Envíalo hasta mañana a las 10:00")).toBeOnTheScreen();
    expect(screen.queryByText(ended)).toBeNull();
  });
});
