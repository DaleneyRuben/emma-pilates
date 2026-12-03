import { render } from "@testing-library/react-native";

import { PlainRow } from "./plain-rows";

// Audit E14 (kit `row`): a two-line row's number and chevron sit in its
// middle, not at the height of its first line.
describe("PlainRow", () => {
  it("centres its value and chevron in the row", async () => {
    const screen = await render(
      <PlainRow
        detail="Mat Pilates · Achumani"
        label="Reservas"
        onPress={jest.fn()}
        testID="row"
        value="3"
      />,
    );

    expect(screen.getByTestId("row")).toHaveStyle({ alignItems: "center" });
  });

  it("keeps the unread dot beside the label", async () => {
    const screen = await render(<PlainRow dot label="Pago confirmado" onPress={jest.fn()} />);

    expect(screen.getByTestId("notification-unread-dot")).toHaveStyle({
      alignSelf: "flex-start",
    });
  });
});
