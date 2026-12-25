import type { PlanQuoteDto } from "@pilates/api-contracts";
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

const achumani = { id: "branch-achumani", name: "Achumani", address: "Calle 16" };
const norte = { id: "branch-norte", name: "Norte", address: "Av. Arce" };

const png = () =>
  new Response(new Uint8Array([137, 80, 78, 71]), { headers: { "Content-Type": "image/png" } });

// E-P09 / E-P09T (decision «Coordinator CAN sell», ADR-0102 reopened): the
// Coordinator sells on the Assistant's screen with the same short copy, and
// takes the cash in one of her own Branches.
function openCoordinatorSale(paid: jest.Mock) {
  const fetcher = routeFetcher({
    "/api/v1/staff-members/current": () =>
      jsonResponse(staffMember("coordinator", "Carolina Rivas", [achumani, norte])),
    "/api/v1/studio-rules": () => jsonResponse(studioRules),
    "/api/v1/transfer-instructions/qr": png,
    "/api/v1/assistant/clients/client-valeria/invoice-data": () =>
      jsonResponse({ invoiceData: { taxId: "6123457", name: "Valeria Mendoza" } }),
    "POST /api/v1/assistant/clients/client-valeria/qr-hold": () =>
      jsonResponse({ amountDueCentavos: 47_600, heldUntil: null }),
    "POST /api/v1/assistant/clients/client-valeria/cash-payments": (init) => {
      paid(JSON.parse(String(init?.body)));
      return jsonResponse({ code: "service_unavailable" }, 503);
    },
  });
  return render(
    <MobileQueryProvider>
      <StaffFetcherContext.Provider value={fetcher}>
        <ConfirmCashPaymentScreen
          route={{
            params: {
              clientId: "client-valeria",
              clientName: "Valeria Mendoza",
              clientPhoto: null,
              quote: {
                ...planQuotes.plans[0],
                priceCentavos: 47_600,
                listPriceCentavos: 56_000,
              } as PlanQuoteDto,
            },
          }}
        />
      </StaffFetcherContext.Provider>
    </MobileQueryProvider>,
  );
}

describe("the Coordinator's sale form", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("takes the cash in one of her Branches with the Assistant's copy", async () => {
    const paid = jest.fn();
    const screen = await openCoordinatorSale(paid);

    // 15A: the Branch is the sale's until she says it is cash.
    expect(await screen.findByText("Sucursal de la venta")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("radio", { name: "Efectivo" }));
    expect(screen.getByText("Sucursal donde recibes el efectivo")).toBeOnTheScreen();
    expect(screen.getByText("Datos de su última compra.")).toBeOnTheScreen();
    expect(screen.queryByText(/Confírmalos con la clienta/)).toBeNull();
    const block = within(screen.getByTestId("payment-charge-block"));
    expect(block.getByText("Bs 476")).toBeOnTheScreen();
    expect(block.getByText("Precio · Bs 560")).toBeOnTheScreen();
    expect(block.getByText("Descuento · −Bs 84")).toBeOnTheScreen();

    await fireEvent.press(screen.getByText("Norte"));
    await fireEvent.press(screen.getByRole("button", { name: "Confirmar Bs 476 en efectivo" }));

    await waitFor(() =>
      expect(paid).toHaveBeenCalledWith(expect.objectContaining({ branchId: "branch-norte" })),
    );
    expect(
      await screen.findByText("No pudimos registrar el pago. Inténtalo de nuevo."),
    ).toBeOnTheScreen();
  });

  it("names the Branch of the sale and waits for the receipt by QR", async () => {
    const screen = await openCoordinatorSale(jest.fn());

    await waitFor(() => expect(screen.getByRole("radio", { name: /^QR/ })).toBeOnTheScreen());
    await fireEvent.press(screen.getByRole("radio", { name: /^QR/ }));

    expect(await screen.findByText("Sucursal de la venta")).toBeOnTheScreen();
    expect(
      screen.queryByText("Fotografíalo o elígelo de la galería si llegó por WhatsApp"),
    ).toBeNull();
    expect(screen.getByRole("button", { name: "Confirmar Bs 476 por QR" })).toBeDisabled();
    expect(screen.getByText("Falta el comprobante")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("payment-charge-block")).getByText("Por confirmar"),
    ).toBeOnTheScreen();
  });
});
