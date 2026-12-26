import { fireEvent, render } from "@testing-library/react-native";

import { priceChangeOf, type PriceChange } from "./price-change";
import { PriceChangedSheet } from "./price-changed-sheet";

const gone: PriceChange = {
  shownCentavos: 24_700,
  amountDueCentavos: 29_000,
  listPriceCentavos: 29_000,
  reason: "founder_places_gone",
};

const open = async (change: PriceChange, warning?: string) => {
  const onClose = jest.fn();
  const onConfirm = jest.fn();
  const screen = await render(
    <PriceChangedSheet
      busy={false}
      change={change}
      confirmLabel={(amount) => `Pagar ${amount}`}
      onClose={onClose}
      onConfirm={onConfirm}
      warning={warning}
    />,
  );
  return { onClose, onConfirm, screen };
};

describe("PriceChangedSheet", () => {
  it("says the discount ran out, both amounts, and asks again", async () => {
    const { onClose, onConfirm, screen } = await open(gone, "Avísale a Paula antes de cobrar.");

    expect(screen.getByText("El precio cambió")).toBeOnTheScreen();
    expect(screen.getByText("Ya no quedan lugares con 15 % de descuento.")).toBeOnTheScreen();
    expect(screen.getByText("Avísale a Paula antes de cobrar.")).toBeOnTheScreen();
    expect(screen.getByText("Bs 247")).toHaveStyle({ textDecorationLine: "line-through" });
    expect(screen.getByText("Bs 290")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Pagar Bs 290" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole("button", { name: "Volver" }));
    await fireEvent.press(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("says the price was updated for any other reason", async () => {
    const { screen } = await open({ ...gone, reason: "price_updated" });

    expect(screen.getByText("El precio de este plan se actualizó.")).toBeOnTheScreen();
  });
});

describe("priceChangeOf", () => {
  const refusal = {
    code: "price_changed",
    amountDueCentavos: 29_000,
    listPriceCentavos: 29_000,
    reason: "founder_places_gone",
  };

  it("reads the refusal beside the amount on screen", () => {
    expect(priceChangeOf(refusal, 24_700)).toEqual(gone);
  });

  it("answers null for any other problem", () => {
    expect(priceChangeOf({ code: "plan_not_purchasable" }, 24_700)).toBeNull();
    expect(priceChangeOf({ code: "price_changed" }, 24_700)).toBeNull();
    expect(priceChangeOf(null, 24_700)).toBeNull();
  });
});
