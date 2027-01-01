import type { PayStatementDto } from "@pilates/api-contracts";
import { NavigationContainer } from "@react-navigation/native";
import { render } from "@testing-library/react-native";

import { PaidEvaluationsScreen } from "./paid-evaluations-screen";
import { PayGroupScreen } from "./pay-group-screen";
import { useOwnPay } from "./use-own-pay";

jest.mock("./use-own-pay", () => ({ useOwnPay: jest.fn() }));

const statement = {
  id: "statement-october",
  staffMemberId: "staff-gabriela",
  month: "2026-10-01",
  periodLabel: "Octubre 2026",
  periodStart: "2026-10-01",
  periodEnd: "2026-11-01",
  state: "approved",
  totalCentavos: 0,
  salaryPaymentId: null,
  lines: [],
} as unknown as PayStatementDto;

const loadPay = (statements: PayStatementDto[]) =>
  jest.mocked(useOwnPay).mockReturnValue({
    loaded: { statements, payments: [] },
    pending: false,
    refreshControl: undefined,
    retry: jest.fn(),
  } as unknown as ReturnType<typeof useOwnPay>);

// R15 (STB-049): an empty screen has the drawing and one sentence, never a bare «Bs 0».
describe("Mis pagos with nothing to list", () => {
  it("says a payment has no classes", async () => {
    loadPay([statement]);
    const screen = await render(
      <NavigationContainer>
        <PayGroupScreen route={{ params: { statementId: statement.id, group: "class" } }} />
      </NavigationContainer>,
    );

    expect(screen.getByText("No hay clases en este pago.")).toBeOnTheScreen();
    expect(screen.queryByText("Sin líneas")).toBeNull();
  });

  it("says there are no paid evaluations yet, with no total", async () => {
    loadPay([]);
    const screen = await render(
      <NavigationContainer>
        <PaidEvaluationsScreen route={{ params: { month: "2026-10" } }} />
      </NavigationContainer>,
    );

    expect(screen.getByText("Todavía no hay evaluaciones pagadas.")).toBeOnTheScreen();
    expect(screen.queryByTestId("paid-evaluations-total")).toBeNull();
  });
});
