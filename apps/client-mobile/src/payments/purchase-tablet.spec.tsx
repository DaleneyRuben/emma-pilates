import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache, WideScreens } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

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

function windowWidth(width: number) {
  jest.spyOn(Dimensions, "get").mockReturnValue({ fontScale: 1, height: 1194, scale: 2, width });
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
    const footer = screen.getByTestId("plan-detail-footer");
    expect(within(footer).getByTestId("tablet-column")).toHaveStyle({ maxWidth: 480 });

    // 08T, back one step: two Plan tiles to a row, 12 pt apart, each its own height.
    await fireEvent.press(screen.getByRole("button", { name: "Volver a Elige tu plan" }));
    await waitFor(() => expect(screen.getByTestId("tablet-grid")).toBeOnTheScreen());
    expect(screen.getByTestId("tablet-grid")).toHaveStyle({ gap: 12 });
    const row = within(screen.getByTestId("tablet-grid-row"));
    expect(row.getByTestId("plan-card-plan-8")).toBeOnTheScreen();
    expect(row.getByTestId("plan-card-plan-12")).toBeOnTheScreen();

    // 10T: the QR beside the receipt, the footer in 480 pt.
    await fireEvent.press(screen.getByRole("button", { name: /^Paquete de 8 clases,/ }));
    await fireEvent.press(await screen.findByTestId("plan-continue-to-payment"));
    await waitFor(() => expect(screen.getByTestId("payment-hero")).toBeOnTheScreen());
    const qr = screen.getByTestId("tablet-columns-left");
    expect(within(qr).getByText("1 · Paga con el QR del estudio")).toBeOnTheScreen();
    const receipt = screen.getByTestId("tablet-columns-right");
    expect(within(receipt).getByText("2 · Sube tu comprobante")).toBeOnTheScreen();
    expect(within(receipt).getByTestId("payment-invoice-row")).toBeOnTheScreen();
    expect(within(screen.getByTestId("payment-footer")).getByTestId("tablet-column")).toHaveStyle({
      maxWidth: 480,
    });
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
    expect(planFooter.getByTestId("tablet-column-stack")).toHaveStyle({ gap: 6 });
    await fireEvent.press(screen.getByTestId("plan-continue-to-payment"));
    const paymentFooter = within(await screen.findByTestId("payment-footer"));
    expect(paymentFooter.getByTestId("tablet-column-stack")).toHaveStyle({ gap: 6 });
  });

  it("centres the payment's result in 480 pt (11T)", async () => {
    windowWidth(834);
    const screen = await render(
      <WideScreens>
        <PaymentStatusView
          onHome={jest.fn()}
          payment={{ amountDueCentavos: 56_000, classAllowance: 8, planName: plan.name }}
          state="pending"
        />
      </WideScreens>,
    );

    // Redesign 11T (rule 27): the facts and the next step in one 480 column.
    const column = screen.getByTestId("tablet-column");
    expect(column).toHaveStyle({ maxWidth: 480 });
    expect(within(column).getByTestId("payment-status-facts")).toBeOnTheScreen();
    expect(within(column).getByText("Listo")).toBeOnTheScreen();
  });
});
