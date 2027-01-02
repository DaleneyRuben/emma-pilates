import { render, within } from "@testing-library/react-native";

import { PayGroupRows } from "./pay-group-rows";
import { payGroups } from "./pay-groups";

// E-M07T: the concept open beside the statement is filled rosa profundo; its
// dot keeps a white ring so a rosa profundo dot does not vanish into the row.
describe("a chosen concept row", () => {
  it("rings its dot in white", async () => {
    const groups = payGroups([
      { kind: "commission", detail: "Lucía Fernández", amountCentavos: 5_000 },
    ]);
    const screen = await render(
      <PayGroupRows groups={groups} onOpen={() => undefined} selectedKey={groups[0]?.key} />,
    );

    const row = screen.getByTestId("pay-group-row");
    expect(row).toHaveStyle({
      backgroundColor: "#93615D",
      borderRadius: 16,
      paddingHorizontal: 16,
    });
    expect(within(row).getByTestId("pay-group-dot")).toHaveStyle({
      borderColor: "#FFFDFA",
      borderWidth: 1.5,
    });
  });
});
