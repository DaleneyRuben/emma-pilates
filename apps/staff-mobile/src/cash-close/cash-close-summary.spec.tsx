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

// E-S07, E-S07a, E-S08b: the difference is the main card, rosa profundo 600.
describe("CashCloseSummary", () => {
  it("draws the difference on the 600 main card", async () => {
    const screen = await render(
      <CashCloseSummary close={close} doneLabel="Listo" onDone={() => undefined} root />,
    );

    expect(screen.getByLabelText("Diferencia, −Bs 10")).toHaveStyle({
      backgroundColor: colors.emphasis,
      borderRadius: radii.hero,
    });
  });
});
