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
    // Audit 2-78: 44 pt to tap, as every board draws it.
    expect(screen.getByTestId("branch-field")).toHaveStyle({ minHeight: 44 });
  });

  // Audit 2-133 (E-R01): a white capsule as wide as its words.
  it("draws a capsule on the ground, and its choices when tapped", async () => {
    const screen = await render(
      <BranchField
        capsule
        onSelect={() => undefined}
        options={branches}
        selectedId="centro"
        selectedName="Centro"
      />,
    );
    const capsule = screen.getByRole("button", { name: "Sucursal: Centro" });
    expect(capsule).toHaveStyle({
      alignSelf: "flex-start",
      backgroundColor: "#FFFDFA",
      minHeight: 44,
      paddingHorizontal: 14,
    });
    await fireEvent.press(capsule);
    expect(screen.getByTestId("branch-field-options")).toBeOnTheScreen();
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
