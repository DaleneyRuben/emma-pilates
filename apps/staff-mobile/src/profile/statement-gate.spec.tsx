import { render } from "@testing-library/react-native";

import { StatementGate } from "./statement-gate";
import type { useOwnPay } from "./use-own-pay";

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual<object>("@react-navigation/native"),
  useNavigation: () => ({ goBack: jest.fn() }),
}));

type Pay = ReturnType<typeof useOwnPay>;

// Board E-M06h: a statement that is gone draws the side drawing in its 148 pt
// disc, then the title and the way back to Mis pagos.
describe("StatementGate", () => {
  it("draws the side figure when the statement is no longer there", async () => {
    const pay = { loaded: { payments: [], statements: [] }, pending: false, retry: jest.fn() };
    const screen = await render(
      <StatementGate header={null} pay={pay as unknown as Pay} statementId="statement-gone">
        {() => <></>}
      </StatementGate>,
    );

    expect(screen.getByText("Esta liquidación ya no está")).toBeOnTheScreen();
    expect(screen.getByTestId("state-screen-illustration")).toHaveStyle({ height: 148 });
    expect(
      screen.queryByTestId("state-screen-icon-card", { includeHiddenElements: true }),
    ).toBeNull();
  });
});
