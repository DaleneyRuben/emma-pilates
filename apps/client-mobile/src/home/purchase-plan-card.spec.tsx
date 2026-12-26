import { render } from "@testing-library/react-native";

import { PurchasePlanCard } from "./home-plan-card";

// Audit 5-24: with every package hidden the price's row went away, and the
// shorter card cut the drawing at the top and left no room under the title.
describe("PurchasePlanCard", () => {
  it("keeps its height with no price to show", async () => {
    const screen = await render(
      <PurchasePlanCard onPurchase={jest.fn()} packagesFromPriceCentavos={47600} />,
    );
    const priced = screen.getByTestId("home-purchase-main-footer").props.style;
    expect(screen.getByText("Desde Bs 476")).toBeOnTheScreen();

    await screen.rerender(
      <PurchasePlanCard onPurchase={jest.fn()} packagesFromPriceCentavos={null} />,
    );
    expect(screen.queryByText(/^Desde/)).toBeNull();
    expect(screen.getByTestId("home-purchase-main-footer")).toHaveStyle(priced);
    expect(screen.getByTestId("home-purchase-main-footer")).toHaveStyle({ minHeight: 44 });
  });
});
