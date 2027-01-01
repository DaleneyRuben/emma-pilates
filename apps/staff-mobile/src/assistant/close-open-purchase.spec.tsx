import type { PlanQuoteDto, UnfinishedPurchaseDto } from "@pilates/api-contracts";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, MobileQueryProvider } from "@pilates/mobile-core";

import { StaffFetcherContext } from "../staff-fetcher";
import { jsonResponse, routeFetcher, studioRules } from "../test-support";
import { staffMember } from "../test-support/usability-fixtures";
import { planQuotes } from "./assistant-fixtures";
import { ConfirmCashPaymentScreen } from "./confirm-cash-payment-screen";

jest.setTimeout(20_000);

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ goBack: jest.fn(), popToTop: jest.fn() }),
}));

const purchase: UnfinishedPurchaseDto = {
  purchaseIntentId: "intent-valentina",
  clientId: "client-valentina",
  name: "Valentina Arce",
  photo: null,
  phone: null,
  classAllowance: 8,
  amountDueCentavos: 47_600,
  hasReceipt: false,
  expiresAt: "2026-12-24T22:20:00.000Z",
  open: true,
  contactable: false,
  holdsFounderPlace: true,
};

const inTheWay = "La clienta tiene una compra en curso desde la app.";

// «Registrar pago» for a Client who started a purchase in her app.
function openSale({
  found = () => jsonResponse({ purchase }),
  close = () => new Response(null, { status: 204 }),
  hold = () => jsonResponse({ code: "purchase_intent_open_exists" }, 409),
}: {
  found?: () => Response;
  hold?: () => Response;
  close?: () => Response;
} = {}) {
  const closed = jest.fn(close);
  const fetcher = routeFetcher({
    "/api/v1/staff-members/current": () =>
      jsonResponse(
        staffMember("assistant", "Camila Rojas", [{ id: "branch-achumani", name: "Achumani" }]),
      ),
    "/api/v1/studio-rules": () => jsonResponse(studioRules),
    "/api/v1/assistant/clients/client-valentina/invoice-data": () =>
      jsonResponse({ invoiceData: null }),
    "POST /api/v1/assistant/clients/client-valentina/cash-payments": () =>
      jsonResponse({ code: "purchase_intent_open_exists" }, 409),
    "POST /api/v1/assistant/clients/client-valentina/qr-hold": () => hold(),
    "/api/v1/assistant/clients/client-valentina/open-purchase": found,
    "POST /api/v1/assistant/purchase-intents/intent-valentina/close": () => closed(),
  });
  const screen = render(
    <MobileQueryProvider>
      <StaffFetcherContext.Provider value={fetcher}>
        <ConfirmCashPaymentScreen
          route={{
            params: {
              clientId: "client-valentina",
              clientName: "Valentina Arce",
              clientPhoto: null,
              quote: { ...planQuotes.plans[0], priceCentavos: 47_600 } as PlanQuoteDto,
            },
          }}
        />
      </StaffFetcherContext.Provider>
    </MobileQueryProvider>,
  );
  return { closed, screen };
}

const charge = { name: "Confirmar Bs 476 en efectivo" };

async function askToClose(options?: Parameters<typeof openSale>[0]) {
  const { closed, screen: rendering } = openSale(options);
  const screen = await rendering;
  await fireEvent.press(await screen.findByRole("radio", { name: "Efectivo" }));
  await waitFor(() => expect(screen.getByRole("button", charge)).toBeEnabled());
  await fireEvent.press(screen.getByRole("button", charge));
  await screen.findByText(inTheWay);
  expect(screen.getByRole("button", charge)).toBeDisabled();
  await fireEvent.press(screen.getByRole("button", { name: "Cerrar su compra" }));
  return { closed, screen };
}

describe("closing the purchase that stops a sale", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("asks first, closes it, and lets reception charge", async () => {
    const { closed, screen } = await askToClose();

    const sheet = within(await screen.findByTestId("close-purchase-sheet"));
    expect(sheet.getByText("¿Cerrar la compra de Valentina?")).toBeOnTheScreen();
    expect(
      sheet.getByText(
        "Podrás cobrarle aquí, o podrá elegir otro plan en su app. Su lugar de fundadora queda libre. Esto no se puede deshacer.",
      ),
    ).toBeOnTheScreen();
    expect(sheet.queryByText(/Subió una foto/)).toBeNull();
    expect(closed).not.toHaveBeenCalled();

    await fireEvent.press(sheet.getByRole("button", { name: "Sí, cerrar compra" }));

    expect(await screen.findByText("Compra cerrada. Ya puedes cobrarle.")).toBeOnTheScreen();
    expect(closed).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(inTheWay)).toBeNull();
    expect(screen.queryByRole("button", { name: "Cerrar su compra" })).toBeNull();
    expect(screen.getByRole("button", charge)).toBeEnabled();
  });

  it("stops the QR too, and shows it once the purchase is closed", async () => {
    let open = true;
    const { closed, screen: rendering } = openSale({
      close: () => {
        open = false;
        return new Response(null, { status: 204 });
      },
      hold: () =>
        open
          ? jsonResponse({ code: "purchase_intent_open_exists" }, 409)
          : jsonResponse({ amountDueCentavos: 47_600, heldUntil: null }),
    });
    const screen = await rendering;
    await fireEvent.press(await screen.findByRole("radio", { name: /^QR/ }));
    await screen.findByText(inTheWay);
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar su compra" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cerrar compra" }));

    expect(await screen.findByText("Compra cerrada. Ya puedes cobrarle.")).toBeOnTheScreen();
    expect(closed).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));
    expect(await screen.findByTestId("front-desk-send")).toBeOnTheScreen();
  });

  // Owner, 2026-12-26: the date was taken away with the form open.
  it("says when she can sell once there is no opening date", async () => {
    const { screen: rendering } = openSale({
      hold: () => jsonResponse({ code: "opening_date_not_set" }, 409),
    });
    const screen = await rendering;
    await fireEvent.press(await screen.findByRole("radio", { name: /^QR/ }));

    expect(
      await screen.findByText("Podrás vender planes cuando haya fecha de apertura."),
    ).toBeOnTheScreen();
    expect(screen.queryByTestId("front-desk-send")).toBeNull();
  });

  it("warns about a photo, and names no founder place she does not hold", async () => {
    const { screen } = await askToClose({
      found: () =>
        jsonResponse({ purchase: { ...purchase, hasReceipt: true, holdsFounderPlace: false } }),
    });

    expect(
      await screen.findByText(
        "Subió una foto: puede que ya haya pagado. Consulta con administración antes de cerrar.",
      ),
    ).toBeOnTheScreen();
    expect(
      screen.getByText(
        "Podrás cobrarle aquí, o podrá elegir otro plan en su app. Esto no se puede deshacer.",
      ),
    ).toBeOnTheScreen();
  });

  it("keeps the question open when closing fails", async () => {
    const { screen } = await askToClose({
      close: () => jsonResponse({ code: "service_unavailable" }, 503),
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cerrar compra" }));

    expect(
      await screen.findByText("No pudimos cerrar la compra. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Sí, cerrar compra" })).toBeEnabled();
  });

  it("leaves it to the Administrator when the receipt came first", async () => {
    const { screen } = await askToClose({
      close: () => jsonResponse({ code: "purchase_intent_not_open" }, 409),
    });
    await fireEvent.press(await screen.findByRole("button", { name: "Sí, cerrar compra" }));

    expect(await screen.findByText("Valentina ya envió su comprobante")).toBeOnTheScreen();
    expect(
      screen.getByText("Esta compra ya no se puede cerrar. Administración revisará el pago."),
    ).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Entendido" }));

    expect(await screen.findByText("La clienta tiene un pago en revisión.")).toBeOnTheScreen();
    expect(screen.queryByRole("button", charge)).toBeNull();
  });

  it("lets reception try again when the purchase already ended", async () => {
    const { closed, screen } = await askToClose({
      found: () => jsonResponse({ purchase: null }),
    });

    await waitFor(() => expect(screen.getByRole("button", charge)).toBeEnabled());
    expect(screen.queryByText(inTheWay)).toBeNull();
    expect(closed).not.toHaveBeenCalled();
  });

  it("says so when the purchase cannot be read", async () => {
    const { screen } = await askToClose({
      found: () => jsonResponse({ code: "service_unavailable" }, 503),
    });

    expect(
      await screen.findByText("No pudimos cerrar la compra. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Cerrar su compra" })).toBeEnabled();
    expect(screen.queryByTestId("close-purchase-sheet")).toBeNull();
  });
});
