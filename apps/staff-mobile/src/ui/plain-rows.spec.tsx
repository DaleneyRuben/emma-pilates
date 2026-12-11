import { render } from "@testing-library/react-native";

import { PlainRow, PlainRowGroup } from "./plain-rows";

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

  // Redesign round 2 (list row §4): the detail truncates on one line.
  it("keeps its detail to one line", async () => {
    const screen = await render(
      <PlainRow detail="Mat Pilates · Achumani · Daniela Ortiz · 50 min" label="Reservas" />,
    );

    expect(screen.getByText("Mat Pilates · Achumani · Daniela Ortiz · 50 min")).toHaveProp(
      "numberOfLines",
      1,
    );
  });

  // Board E-F06 (audit E24): an unread notice fills its icon's disc rosa
  // profundo and keeps its dot by the chevron, after the words.
  it("fills an unread notice's disc and puts its dot by the chevron", async () => {
    const screen = await render(
      <PlainRow dot icon="money" label="Pago confirmado" onPress={jest.fn()} testID="row" />,
    );

    expect(screen.getByTestId("plain-row-disc")).toHaveStyle({ backgroundColor: "#93615D" });
    const order = screen
      .getAllByTestId(/^(notification-unread-dot|plain-row-disc)$/)
      .map((node) => node.props.testID);
    expect(order).toEqual(["plain-row-disc", "notification-unread-dot"]);
  });

  // Audit SE-07 (E-F06, E-C08): the rules between rows are inset, not full width.
  it("insets the hairline between a group's rows", async () => {
    const screen = await render(
      <PlainRowGroup>
        <PlainRow key="a" label="Uno" />
        <PlainRow key="b" label="Dos" />
      </PlainRowGroup>,
    );

    expect(screen.getByTestId("row-hairline")).toHaveStyle({ marginHorizontal: 14 });
  });
});
