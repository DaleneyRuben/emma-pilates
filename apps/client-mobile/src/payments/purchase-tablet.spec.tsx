import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, WideScreens } from "@pilates/mobile-core";
import { Dimensions } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { jsonResponse, routeFetcher } from "../test-support";
import { PaymentStatusView } from "./payment-status-view";
import { baseRoutes, intent, openPlanDetail, plan } from "./purchase-test-support";

jest.setTimeout(30_000);

const otherPlan = {
  ...plan,
  id: "plan-12",
  name: "12 clases",
  classAllowance: 12,
  priceCentavos: 82_000,
};

const fetcher = () =>
  routeFetcher({
    ...baseRoutes(0),
    "/api/v1/plans": () => jsonResponse([plan, otherPlan]),
    "POST /api/v1/purchase-intents": () => jsonResponse(intent, 201),
  });

function windowWidth(width: number, height = 1194) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height, scale: 2, width });
}

// Follow-up 289: 08T to 11T, buying a Plan on a tablet.
describe("Buying a Plan on a tablet", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
    jest.restoreAllMocks();
  });

  it("lays out Elegir plan, Detalle del plan and Pago in the tablet boards", async () => {
    windowWidth(834);
    const screen = await openPlanDetail(fetcher());

    // 09T: the price and what it includes beside the start and the breakdown.
    const left = screen.getByTestId("tablet-columns-left");
    expect(left).toHaveStyle({ flex: 1 });
    // Round 2 (C09): no price card; the price lives in the breakdown on the right.
    expect(screen.queryByTestId("plan-hero")).toBeNull();
    expect(within(left).getByText("Qué incluye")).toBeOnTheScreen();
    expect(within(screen.getByTestId("tablet-columns-right")).getByText("Total")).toBeOnTheScreen();
    // UI audit, CLI-008: «Pagar» ends the right column, as wide as it.
    expect(
      within(screen.getByTestId("tablet-columns-right")).getByTestId("plan-detail-footer"),
    ).toBeOnTheScreen();

    // 08T, back one step: one layer for each Plan, as wide as the screen (follow-up 357).
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Elige tu plan" }));
    await waitFor(() => expect(screen.getByTestId("plan-card-plan-8")).toBeOnTheScreen());
    expect(screen.getByTestId("plan-card-plan-8")).toHaveStyle({ paddingHorizontal: 56 });
    expect(screen.getByTestId("plan-card-plan-12")).toBeOnTheScreen();
    expect(screen.queryByTestId("tablet-grid")).toBeNull();

    // 10T (follow-up 361): the layers one under the other, their content in 520 pt.
    await fireEvent.press(screen.getByRole("button", { name: /^Paquete de 8 clases,/ }));
    await fireEvent.press(await screen.findByTestId("plan-continue-to-payment"));
    await waitFor(() => expect(screen.getByTestId("payment-hero")).toBeOnTheScreen());
    const qr = screen.getByTestId("payment-layer-qr");
    expect(qr).toHaveStyle({ paddingHorizontal: 157 });
    expect(within(qr).getByText("1 · Paga con el QR del estudio")).toBeOnTheScreen();
    expect(
      within(screen.getByTestId("payment-layer-receipt")).getByText("2 · Sube tu comprobante"),
    ).toBeOnTheScreen();
    const last = screen.getByTestId("payment-layer-last");
    expect(within(last).getByTestId("payment-invoice-row")).toBeOnTheScreen();
    expect(within(last).getByRole("button", { name: "Guardar QR" })).toBeOnTheScreen();
    expect(screen.queryByTestId("payment-panel")).toBeNull();
  });

  it("puts the payment's layers on a panel beside the amount, held sideways", async () => {
    windowWidth(1194, 834);
    const screen = await openPlanDetail(fetcher());

    await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));
    const panel = within(await screen.findByTestId("payment-panel"));
    expect(panel.getByText("1 · Paga con el QR del estudio")).toBeOnTheScreen();
    expect(panel.queryByText("Monto exacto")).toBeNull();
    expect(within(screen.getByTestId("payment-side")).getByText("Monto exacto")).toBeOnTheScreen();
  });

  it("keeps the phone's Plan list and single stacks under 768 pt", async () => {
    windowWidth(390);
    const screen = await openPlanDetail(fetcher());

    expect(screen.queryByTestId("tablet-columns")).toBeNull();
    expect(screen.queryByTestId("tablet-column")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Elige tu plan" }));
    await waitFor(() => expect(screen.getByTestId("plan-card-plan-12")).toBeOnTheScreen());
    expect(screen.queryByTestId("tablet-grid")).toBeNull();
  });

  // Round 2 (C09, C10b): «Pagar» and «Enviar comprobante» end the page with no line above.
  it("ends a phone's Detalle del plan and Pago with the button alone", async () => {
    windowWidth(390);
    const screen = await openPlanDetail(fetcher());

    const planFooter = within(screen.getByTestId("plan-detail-footer"));
    expect(planFooter.queryByText("Pagas por QR y subes tu comprobante")).toBeNull();
    expect(planFooter.getAllByRole("button")).toHaveLength(1);
    await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));
    const paymentFooter = within(await screen.findByTestId("payment-footer"));
    expect(paymentFooter.getAllByRole("button")).toHaveLength(1);
  });

  it("keeps a payment in review in 460 pt over the whole layer (11T)", async () => {
    windowWidth(834);
    const screen = await render(
      <SafeAreaInsetsContext.Provider value={{ bottom: 20, left: 0, right: 0, top: 24 }}>
        <WideScreens>
          <PaymentStatusView
            onHome={jest.fn()}
            payment={{ amountDueCentavos: 56_000, classAllowance: 8, planName: plan.name }}
            state="pending"
          />
        </WideScreens>
      </SafeAreaInsetsContext.Provider>,
    );

    // Follow-up 361 (11T): the layer spans the screen, its rows and button 460.
    const layer = within(screen.getByTestId("payment-status-facts"));
    expect(layer.getByTestId("review-column")).toHaveStyle({ maxWidth: 460 });
    expect(layer.getByText("Listo")).toBeOnTheScreen();
  });
});
