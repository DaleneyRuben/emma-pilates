import { spacing, Text } from "@pilates/mobile-core";
import { cleanup, render } from "@testing-library/react-native";
import { Dimensions } from "react-native";

import { TabletGrid } from "./assistant-layout";

// E-P01T: «cuadricula» is two equal columns, 12 pt apart, reaching both gutters.
describe("TabletGrid on a tablet", () => {
  beforeEach(() => {
    jest
      .spyOn(Dimensions, "get")
      .mockReturnValue({ width: 834, height: 1194, scale: 2, fontScale: 1 });
  });

  afterEach(async () => {
    await cleanup();
    jest.restoreAllMocks();
  });

  it("pairs the cards in rows of two equal columns", async () => {
    const screen = await render(
      <TabletGrid testID="grid">
        <Text variant="cuerpo">Uno</Text>
        <Text variant="cuerpo">Dos</Text>
        <Text variant="cuerpo">Tres</Text>
      </TabletGrid>,
    );

    const rows = screen.getAllByTestId("grid-row");
    expect(rows).toHaveLength(2);
    for (const row of rows) expect(row).toHaveStyle({ flexDirection: "row", gap: spacing.md });
    const cells = screen.getAllByTestId("grid-cell");
    // The odd last card keeps one column, beside an empty one.
    expect(cells).toHaveLength(4);
    for (const cell of cells) expect(cell).toHaveStyle({ flexBasis: 0, flexGrow: 1 });
  });
});
