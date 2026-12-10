import { cleanup, fireEvent, waitFor, within } from "@testing-library/react-native";
import { clearMobileQueryCache } from "@pilates/mobile-core";
import { Dimensions } from "react-native";

import { jsonResponse } from "../test-support";
import { approvedOctober, openMyPay, pinPayDay } from "./staff-pay-test-support";

jest.setTimeout(20_000);

// Boards E-M01T and E-M06T: Mis pagos beside the chosen statement on a tablet.
describe("Staff Mis pagos on a tablet", () => {
  pinPayDay();
  beforeEach(() => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 1024, height: 1366, scale: 2, fontScale: 1 });
  });
  afterEach(async () => {
    jest.restoreAllMocks();
    await cleanup();
    clearMobileQueryCache();
  });

  // E-M01T: the list column holds only the header, Historial and the QR row;
  // the total stands in the panel.
  it("leaves the summary card out of the list beside the statement", async () => {
    const screen = await openMyPay();

    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(detail().getByTestId("pay-statement")).toBeOnTheScreen());
    const list = within(screen.getByTestId("list-detail-list"));
    expect(list.getByText("Historial")).toBeOnTheScreen();
    expect(list.queryByTestId("pay-summary")).toBeNull();
    expect(screen.queryByTestId("pay-summary")).toBeNull();
  });

  // E-M01dT: with nothing open the last payment stands in one 560 column, and
  // a statement opens beside the list only once tapped.
  it("keeps one column with the last payment until a statement is tapped", async () => {
    const screen = await openMyPay({ statements: () => jsonResponse([approvedOctober]) });

    const summary = within(await waitFor(() => screen.getByTestId("pay-summary")));
    expect(summary.getByText("Último pago · dom 1 nov")).toBeOnTheScreen();
    expect(screen.queryByTestId("list-detail")).toBeNull();
    const october = screen.getByRole("button", { name: /^Pago de octubre,/ });
    expect(october).not.toHaveStyle({ backgroundColor: "#93615D" });

    await fireEvent.press(october);
    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(detail().getByTestId("pay-statement")).toBeOnTheScreen());
    expect(screen.getByRole("button", { name: /^Pago de octubre,/ })).toHaveStyle({
      backgroundColor: "#93615D",
    });
  });

  // E-M07T: a concept opens by day beside its statement, its row filled.
  it("opens a concept by day beside its statement", async () => {
    const screen = await openMyPay();
    await fireEvent.press(
      await waitFor(() => screen.getByRole("button", { name: /^Pago de octubre,/ })),
    );
    const panel = within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(panel.getByText("Octubre 2026")).toBeOnTheScreen());

    await fireEvent.press(
      panel.getByRole("button", { name: /^Clases canceladas por pocas reservas,/ }),
    );
    const split = await waitFor(() => screen.getByTestId("pay-statement-split"));
    const statement = within(within(split).getByTestId("pay-statement-split-list"));
    const day = () => within(within(split).getByTestId("pay-statement-split-detail"));
    expect(statement.getByText("Octubre 2026")).toBeOnTheScreen();
    expect(
      statement.getByRole("button", { name: /^Clases canceladas por pocas reservas,/ }),
    ).toHaveStyle({
      backgroundColor: "#93615D",
    });
    await waitFor(() =>
      expect(day().getByText("Clases canceladas por pocas reservas")).toBeOnTheScreen(),
    );
    expect(day().getByTestId("pay-group")).toBeOnTheScreen();

    await fireEvent.press(statement.getByRole("button", { name: /^Clases dictadas,/ }));
    await waitFor(() => expect(day().getByText("Clases dictadas")).toBeOnTheScreen());
    expect(statement.getByRole("button", { name: /^Clases dictadas,/ })).toHaveStyle({
      backgroundColor: "#93615D",
    });
    expect(
      statement.getByRole("button", { name: /^Clases canceladas por pocas reservas,/ }),
    ).not.toHaveStyle({
      backgroundColor: "#93615D",
    });
  });
});
