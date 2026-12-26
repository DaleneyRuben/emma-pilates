import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";

import App from "../../App";
import { createStaffRuntime, jsonResponse, openToConfirm, routeFetcher } from "../test-support";

jest.setTimeout(20_000);

const administrator = {
  id: "staff-2",
  name: "Paola Mendoza",
  email: "paola.mendoza@example.com",
  phone: null,
  role: "administrator",
  branches: [],
};
const submittedAt = new Date(Date.now() - 20 * 60_000).toISOString();
const payment = (id: string, clientName: string) => ({
  amountDueCentavos: 56_000,
  clientName,
  id,
  planName: "Paquete de 8 clases",
  receiptAvailable: false,
  submittedAt,
});
const review = (id: string, clientName: string) => ({
  amountDueCentavos: 56_000,
  classAllowance: 8,
  clientName,
  creditAppliedCentavos: 0,
  decidedAt: null,
  durationDays: 30,
  durationMonths: 1,
  id,
  method: "transfer",
  planId: "plan-1",
  planName: "Paquete de 8 clases",
  planPriceCentavos: 56_000,
  receipt: null,
  receiptUrl: null,
  rejectionReason: null,
  state: "pending",
  submittedAt,
  subscriptionId: null,
});

// Board E-D04 (decision 5.5): no state on the hero, the facts as rows with
// their icon on a disc, the breakdown folded under «Ver desglose», and
// «Confirmar pago» / «Rechazar» in the pinned «pie de acción».
describe("Confirmar pago as the board draws it", () => {
  afterEach(async () => {
    await cleanup();
    clearMobileQueryCache();
  });

  it("draws the facts, folds the breakdown and pins the actions", async () => {
    const screen = await render(
      <App
        runtime={createStaffRuntime(
          routeFetcher({
            "/api/v1/staff-members/current": () => jsonResponse(administrator),
            "/api/v1/notifications/unread-count": () => jsonResponse({ unread: 0 }),
            "/api/v1/administrator/payments/pending": () =>
              jsonResponse([payment("payment-1", "Carla Mendoza")]),
            "/api/v1/administrator/payments/payment-1": () =>
              jsonResponse({
                ...review("payment-1", "Carla Mendoza"),
                discountCentavos: 9_900,
                invoiceData: { name: "Carla Mendoza", taxId: "4512367" },
                planPriceCentavos: 65_900,
              }),
          }),
          "administrator",
        )}
      />,
    );
    await openToConfirm(screen);
    await fireEvent.press(
      await screen.findByRole("button", { name: /^Confirmar pago de Carla Mendoza/ }),
    );

    await waitFor(() => expect(screen.getByTestId("review-facts")).toBeOnTheScreen());
    expect(screen.queryByTestId("review-state")).toBeNull();
    expect(
      within(screen.getByTestId("review-facts")).getAllByTestId("plain-row-disc").length,
    ).toBeGreaterThan(1);
    // 344u: the fold arrow ends with its block.
    const fold = within(screen.getByTestId("payment-breakdown")).getByTestId("chevron", {
      includeHiddenElements: true,
    });
    expect(StyleSheet.flatten(fold.props.style).marginRight).toBeLessThan(0);
    // E-D04: «Podrás subir la factura…» is gone.
    expect(screen.queryByText(/^Podrás subir la factura/)).toBeNull();
    expect(screen.getByTestId("review-actions")).toHaveStyle({ backgroundColor: "#FAF7F2" });
    // Follow-up 379: the facts wait under the receipt, over the pinned buttons.
    await fireEvent(screen.getByTestId("review-facts"), "layout", {
      nativeEvent: { layout: { height: 400, width: 390, x: 0, y: 0 } },
    });
    await fireEvent(screen.getByTestId("review-facts"), "contentSizeChange", 390, 700);
    expect(screen.getByTestId("foot-fade")).toHaveProp("pointerEvents", "none");

    expect(screen.queryByText("Total")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Ver desglose" }));
    expect(within(screen.getByText("Total").parent!).getByText("Bs 560")).toHaveStyle({
      fontFamily: "FiraSans_500Medium",
    });
  });
});
