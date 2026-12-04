import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { BranchField } from "./branch-field";

const branches = [
  { id: "centro", name: "Centro" },
  { id: "achumani", name: "Achumani" },
];

// E-D12, E-H11: the Branch line spans its card, the chevron at its right edge.
describe("BranchField", () => {
  it("spans its card with the chevron at the end", async () => {
    const screen = await render(
      <BranchField
        onSelect={() => undefined}
        options={branches}
        selectedId="centro"
        selectedName="Centro"
      />,
    );

    const line = StyleSheet.flatten(screen.getByTestId("branch-field").props.style);
    expect(line.alignSelf).toBe("stretch");
    expect(screen.getByText(/^Sucursal/)).toHaveStyle({ flex: 1 });
  });
});
