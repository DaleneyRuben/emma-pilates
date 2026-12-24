import { render, within } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { PaymentLoading, PaymentStatusLoading } from "../payments/payment-loading";
import { planLayout } from "./plan-layout";
import { PlanDetailLoading, PlansLoading } from "./plans-loading";

const phone = { fontScale: 1, height: 844, insetTop: 46, width: 390 };
const hidden = { includeHiddenElements: true };

async function loading(element: ReactElement, label: string) {
  const screen = await render(element);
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

  it("C09a: the plan's card, what it includes, the days and the button", async () => {
    const area = await loading(<PlanDetailLoading />, "Cargando plan");

    expect(area.getByTestId("skeleton-main-card")).toHaveStyle({ height: 112 });
    expect(area.getAllByTestId("plan-loading-include")).toHaveLength(4);
    expect(area.getAllByTestId("plan-loading-day", hidden)).toHaveLength(6);
    expect(area.getAllByTestId("skeleton-title")).toHaveLength(3);
    expect(area.getByTestId("skeleton-button")).toBeOnTheScreen();
  });

  it("C10l: the payment's card, the QR, receipt and invoice rows and the button", async () => {
    const area = await loading(<PaymentLoading />, "Cargando pago");

    expect(area.getByTestId("skeleton-main-card")).toHaveStyle({ height: 118 });
    expect(area.getByTestId("payment-loading-qr", hidden)).toHaveStyle({ height: 108, width: 108 });
    expect(area.getAllByTestId("skeleton-disc-row")).toHaveLength(2);
    expect(area.getByTestId("skeleton-button")).toBeOnTheScreen();
  });

  it("C11a: the result disc, its title, two cards and the button", async () => {
    const area = await loading(<PaymentStatusLoading />, "Cargando pago");

    expect(area.getByTestId("payment-status-loading-disc")).toHaveStyle({ marginTop: 8 });
    expect(area.getAllByTestId("payment-status-loading-card", hidden)).toHaveLength(2);
    expect(area.getByTestId("skeleton-button")).toBeOnTheScreen();
    expect(area.queryByTestId("skeleton-row")).toBeNull();
  });
});
