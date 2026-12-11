import { fireEvent, render, within } from "@testing-library/react-native";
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

  // E-D12c, E-D37a: open, the chips take the line's place; a choice closes them.
  it("shows only the Branch chips while open", async () => {
    const chosen: string[] = [];
    const screen = await render(
      <BranchField
        allLabel="Todas las sucursales"
        onSelect={(id) => chosen.push(id)}
        options={branches}
        selectedId="centro"
        selectedName="Centro"
      />,
    );

    await fireEvent.press(screen.getByRole("button", { name: "Sucursal: Centro" }));

    expect(screen.queryByText(/^Sucursal/)).toBeNull();
    const chips = within(screen.getByTestId("branch-field-options"));
    await fireEvent.press(chips.getByText("Achumani"));
    expect(chosen).toEqual(["achumani"]);
    expect(screen.getByText(/^Sucursal/)).toBeOnTheScreen();
  });
});
