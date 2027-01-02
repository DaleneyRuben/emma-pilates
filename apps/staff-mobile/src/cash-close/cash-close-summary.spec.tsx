import { colors, radii } from "@pilates/mobile-core";
import { render } from "@testing-library/react-native";

import { CashCloseSummary } from "./cash-close-summary";

const close = {
  id: "close-1",
  branchId: "branch-centro",
  businessDate: "2026-10-23",
  expectedCentavos: 52_000,
  cashPaymentCount: 3,
  countedCentavos: 51_000,
  differenceCentavos: -1_000,
  note: null,
  closedAt: "2026-10-23T23:05:00.000Z",
  closedByName: "Camila Rojas",
};

// E-S07, E-S07T, E-S08b (OQ-15 a): one summary in S07's words for both entry points.
describe("CashCloseSummary", () => {
  it("draws «Faltan Bs 10» on the 600 main card", async () => {
    const screen = await render(<CashCloseSummary close={close} root />);

    // The card; the figure inside it says the same words.
    expect(screen.getAllByLabelText("Faltan Bs 10")[0]).toHaveStyle({
      backgroundColor: colors.emphasis,
      borderRadius: radii.hero,
    });
    expect(screen.queryByText("Diferencia")).toBeNull();
  });

  it("lists Esperado and Contaste, and no button", async () => {
    const screen = await render(<CashCloseSummary close={close} root={false} />);

    expect(screen.getByText("Esperado")).toBeOnTheScreen();
    expect(screen.getByText("Bs 520")).toBeOnTheScreen();
    expect(screen.getByText("Contaste")).toBeOnTheScreen();
    expect(screen.getByText("Bs 510")).toBeOnTheScreen();
    expect(screen.queryByText("Efectivo esperado")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  // V13-6: «Faltan» alone read as lost money.
  it("names the voided sales between what was expected and what she counted", async () => {
    const screen = await render(<CashCloseSummary close={close} root voidedCashCentavos={1_000} />);

    expect(screen.getByLabelText("Ventas anuladas (efectivo en caja), Bs 10")).toBeOnTheScreen();
    expect(
      screen.getAllByText(/^(Esperado|Ventas anuladas .*|Contaste)$/).map((row) => row.children[0]),
    ).toEqual(["Esperado", "Ventas anuladas (efectivo en caja)", "Contaste"]);
  });

  it("asks nothing about a close that matches", async () => {
    const screen = await render(
      <CashCloseSummary
        close={{ ...close, countedCentavos: 52_000, differenceCentavos: 0, explanation: null }}
        onExplain={jest.fn()}
        root
      />,
    );

    expect(screen.queryByRole("button")).toBeNull();
  });

  it("says «Sobran» when there is more cash than expected", async () => {
    const screen = await render(
      <CashCloseSummary
        close={{ ...close, countedCentavos: 52_550, differenceCentavos: 550 }}
        root
      />,
    );

    expect(screen.getByText("Sobran Bs 5,50")).toBeOnTheScreen();
  });
});
