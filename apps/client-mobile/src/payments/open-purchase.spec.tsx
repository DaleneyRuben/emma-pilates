import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { onlineManager } from "@tanstack/react-query";
import { Linking } from "react-native";

import App from "../../App";
import { createClientRuntime, jsonResponse, routeFetcher } from "../test-support";
import {
  baseRoutes,
  intent,
  payment,
  pickReceiptPhoto,
  plan,
  uploadRoutes,
} from "./purchase-test-support";

jest.setTimeout(30_000);
jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);

type Routes = Parameters<typeof routeFetcher>[0];

const gone = () => jsonResponse({ code: "purchase_intent_not_found" }, 404);
const closePath = "POST /api/v1/purchase-intents/intent-1/close";
const biggerPlan = {
  ...plan,
  classAllowance: 12,
  id: "plan-12",
  name: "Paquete de 12 clases",
  priceCentavos: 82_000,
};
const branch = (whatsappNumbers: string[]) => ({
  address: "Calle 10 de Achumani",
  id: "branch-achumani",
  mapsUrl: null,
  name: "Achumani",
  whatsappNumbers: whatsappNumbers.map((phone) => ({ label: null, phone })),
});
const activeSubscription = {
  status: "active",
  subscription: {
    classesRemaining: 6,
    endsOn: "2026-10-28",
    id: "subscription-1",
    planName: "Trimestral 36 clases",
    startsOn: "2026-09-28",
    totalClasses: 36,
  },
};

/** The API with her purchase open until it is closed or sent. */
function studio(extra: Routes = {}) {
  let open = true;
  let closed = 0;
  const routes: Routes = {
    ...baseRoutes(0),
    ...uploadRoutes,
    "/api/v1/plans": () => jsonResponse([plan, biggerPlan]),
    "/api/v1/plans/plan-12": () => jsonResponse(biggerPlan),
    "/api/v1/purchase-intents/current": () => (open ? jsonResponse(intent) : gone()),
    [closePath]: () => {
      open = false;
      closed += 1;
      return new Response(null, { status: 204 });
    },
    "POST /api/v1/purchase-intents/intent-1/submit": () => {
      open = false;
      return jsonResponse(payment, 201);
    },
    "/api/v1/payments/current": () =>
      open || closed > 0 ? jsonResponse({ code: "payment_not_found" }, 404) : jsonResponse(payment),
    ...extra,
  };
  return { closed: () => closed, fetcher: routeFetcher(routes) };
}

const openInicio = async (fetcher: typeof globalThis.fetch) => {
  const runtime = createClientRuntime(fetcher);
  const screen = await render(<App runtime={runtime} />);
  await screen.findByText("Accesos rápidos", undefined, { timeout: 10_000 });
  return Object.assign(screen, { runtime });
};
type Screen = Awaited<ReturnType<typeof openInicio>>;

const openPayment = async (screen: Screen) => {
  await fireEvent.press(await screen.findByTestId("home-send-receipt"));
  await screen.findByText("Pago por transferencia");
};
const choosePhoto = async (screen: Screen) => {
  pickReceiptPhoto();
  await fireEvent.press(
    await screen.findByRole("button", { name: "Sube tu comprobante de transferencia" }),
  );
  await screen.findByText("Comprobante listo");
};
const sheetOf = async (screen: Screen) => within(await screen.findByTestId("change-plan-sheet"));
const ended = "Se terminó el plazo para enviar tu comprobante.";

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

    expect(await screen.findByText("Comprobante listo")).toBeOnTheScreen();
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
    expect(first.getByRole("button", { name: "Enviar comprobante" })).toBeDisabled();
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
    await fireEvent.press(sheet.getByRole("button", { name: "Cerrarla y elegir este plan" }));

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
});
