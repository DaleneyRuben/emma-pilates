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
    const october = screen.getByRole("button", { name: /^Liquidación de octubre 2026,/ });
    expect(october).not.toHaveStyle({ backgroundColor: "#93615D" });

    await fireEvent.press(october);
    const detail = () => within(screen.getByTestId("list-detail-detail"));
    await waitFor(() => expect(detail().getByTestId("pay-statement")).toBeOnTheScreen());
    expect(screen.getByRole("button", { name: /^Liquidación de octubre 2026,/ })).toHaveStyle({
      backgroundColor: "#93615D",
    });
  });
});
