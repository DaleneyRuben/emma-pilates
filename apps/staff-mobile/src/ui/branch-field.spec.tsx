import { fireEvent, render, within } from "@testing-library/react-native";

import { BranchField } from "./branch-field";

const branches = [
  { id: "centro", name: "Centro" },
  { id: "achumani", name: "Achumani" },
];

describe("BranchField", () => {
  // R14 (E-R01): one white capsule as wide as its words, wherever it stands.
  it("draws a capsule, and its choices when tapped", async () => {
    const screen = await render(
      <BranchField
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
    expect(capsule).toHaveTextContent("Sucursal Centro");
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
