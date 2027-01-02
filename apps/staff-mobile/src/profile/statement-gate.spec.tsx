import { render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { StatementGate } from "./statement-gate";
import type { useOwnPay } from "./use-own-pay";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual<object>("@react-navigation/native"),
  useNavigation: () => ({ goBack: jest.fn() }),
}));

type Pay = ReturnType<typeof useOwnPay>;

// Board E-M06h: a statement that is gone draws the side drawing in its 148 pt
// disc, then «Este pago ya no está» and «Listo» (decision 1.4).
describe("StatementGate", () => {
  it("draws the side figure when the statement is no longer there", async () => {
    const pay = { loaded: { payments: [], statements: [] }, pending: false, retry: jest.fn() };
    const screen = await render(
      <StatementGate back="Mis pagos" pay={pay as unknown as Pay} statementId="statement-gone">
        {() => <></>}
      </StatementGate>,
    );

    expect(screen.getByText("Este pago ya no está")).toBeOnTheScreen();
    expect(screen.getByText("Mis pagos")).toBeOnTheScreen();
    expect(screen.queryByText(/^Puede que administración/)).toBeNull();
    expect(screen.getByRole("button", { name: "Listo" })).toBeOnTheScreen();
    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({
      height: 168,
      width: 240,
    });
    expect(
      screen.queryByTestId("state-screen-icon-card", { includeHiddenElements: true }),
    ).toBeNull();
  });

  // STA-034 (rule R01): alone on a tablet, the way back starts with the column.
  it.each([
    ["is gone", { payments: [], statements: [] }],
    // E-M06i.
    ["could not load", null],
  ])("starts «Mis pagos» where the centred column starts when it %s", async (_case, loaded) => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 820, scale: 2, width: 1180 });
    const pay = { loaded, pending: false, retry: jest.fn() };
    const screen = await render(
      <StatementGate back="Mis pagos" pay={pay as unknown as Pay} statementId="statement-gone">
        {() => <></>}
      </StatementGate>,
    );

    expect(screen.getByTestId("back-bar-block-content")).toHaveStyle({
      alignSelf: "center",
      maxWidth: 560,
    });
    jest.restoreAllMocks();
  });

  it("keeps the way back at the left while it loads, as the statement then does", async () => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ fontScale: 1, height: 820, scale: 2, width: 1180 });
    const pay = { loaded: null, pending: true, retry: jest.fn() };
    const screen = await render(
      <StatementGate back="Mis pagos" pay={pay as unknown as Pay} statementId="statement-1">
        {() => <></>}
      </StatementGate>,
    );

    expect(screen.getByText("Mis pagos")).toBeOnTheScreen();
    expect(screen.queryByTestId("back-bar-block-content")).toBeNull();
    jest.restoreAllMocks();
  });

  // E-M06i: «No pudimos cargar tu pago.» in red, with «Reintentar».
  it("says her pay could not load", async () => {
    const retry = jest.fn();
    const pay = { loaded: null, pending: false, retry };
    const screen = await render(
      <StatementGate back="Mis pagos" pay={pay as unknown as Pay} statementId="statement-1">
        {() => <></>}
      </StatementGate>,
    );

    expect(screen.getByText("No pudimos cargar tu pago.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeOnTheScreen();
  });
});
