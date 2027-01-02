import { fireEvent, render, within } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { PaymentLoading, PaymentStatusLoading } from "../payments/payment-loading";
import { planLayout } from "./plan-layout";
import { PlanDetailLoading, PlansLoading } from "./plans-loading";

jest.mock("../ui/back-label", () => ({ useBackLabel: () => "Detalle del plan" }));

const metrics = {
  frame: { height: 844, width: 390, x: 0, y: 0 },
  insets: { bottom: 34, left: 0, right: 0, top: 46 },
};
const phone = { fontScale: 1, height: 844, insetTop: 46, width: 390 };
const hidden = { includeHiddenElements: true };

async function loading(element: ReactElement, label: string) {
  const screen = await render(
    <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>,
  );
  return within(screen.getByRole("progressbar", { name: label }));
}

// C08x, C09a, C10l, C11a: each purchase screen loads in its own shape.
describe("purchase loading shapes", () => {
  it("C08x: the offer and three layers with a price and no thumbnail", async () => {
    const area = await loading(<PlansLoading layout={planLayout(phone)} />, "Cargando planes");

    expect(area.getByTestId("plans-loading-banner", hidden)).toBeOnTheScreen();
    expect(area.getAllByTestId("plans-loading-row")).toHaveLength(3);
    expect(area.queryByTestId("skeleton-row")).toBeNull();
  });

  it("C09a: what it includes, the days, the breakdown and the button, with no rose card", async () => {
    const area = await loading(<PlanDetailLoading />, "Cargando plan");

    expect(area.queryByTestId("skeleton-main-card")).toBeNull();
    expect(area.getAllByTestId("plan-loading-include")).toHaveLength(4);
    expect(area.getAllByTestId("plan-loading-day", hidden)).toHaveLength(5);
    expect(area.getAllByTestId("skeleton-title")).toHaveLength(3);
    expect(area.getByTestId("skeleton-button")).toBeOnTheScreen();
  });

  // UI audit, CLI-004: the payment's own page, not the old card and lists.
  it("C10l: the amount on the ground, then the QR, the receipt and the button on their layers", async () => {
    const onBack = jest.fn();
    const screen = await render(<PaymentLoading onBack={onBack} />);

    const amount = within(screen.getByRole("progressbar", { name: "Cargando pago" }));
    expect(amount.getByTestId("payment-loading-amount", hidden)).toBeTruthy();
    for (const layer of ["qr", "receipt", "last"])
      expect(screen.getByTestId(`payment-layer-${layer}`)).toBeOnTheScreen();
    expect(screen.getByTestId("payment-loading-qr", hidden)).toBeTruthy();
    expect(screen.queryByTestId("skeleton-main-card")).toBeNull();
    expect(screen.queryByTestId("skeleton-list")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: /^Volver/ }));
    expect(onBack).toHaveBeenCalled();
  });

  it("X-C-019: «Regulariza tu pago» keeps its title while it loads", async () => {
    const screen = await render(<PaymentLoading onBack={jest.fn()} title="Regulariza tu pago" />);

    expect(screen.getByRole("header", { name: "Regulariza tu pago" })).toBeOnTheScreen();
  });

  it("C11a: the title in the middle, the drawing and the facts on their layer", async () => {
    const area = await loading(<PaymentStatusLoading />, "Cargando pago");

    expect(area.getByTestId("payment-status-loading-title", hidden)).toBeTruthy();
    expect(area.getByTestId("payment-status-loading-drawing", hidden)).toBeTruthy();
    expect(area.getByTestId("payment-status-loading-layer")).toBeOnTheScreen();
    expect(area.queryByTestId("skeleton-row")).toBeNull();
  });
});
