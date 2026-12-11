import { render } from "@testing-library/react-native";

import { DetailRows } from "./subscription-parts";

// Tester item 4: on an Android phone «Empezó jue 10 dic» lost its month, the
// value squeezed by a label that took every spare point. The short key keeps
// its own width and the value has the rest of the row.
describe("DetailRows", () => {
  it("gives the value the row's spare width so a date stays whole", async () => {
    const screen = await render(<DetailRows rows={[["Empezó", "jue 10 dic"]]} title="Detalles" />);

    expect(screen.getByText("Empezó")).toHaveStyle({ flexShrink: 0 });
    expect(screen.getByText("Empezó")).not.toHaveStyle({ flex: 1 });
    expect(screen.getByText("jue 10 dic")).toHaveStyle({ flex: 1, textAlign: "right" });
  });
});
