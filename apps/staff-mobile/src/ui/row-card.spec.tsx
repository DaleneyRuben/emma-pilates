import { render, within } from "@testing-library/react-native";

import { Text } from "@pilates/mobile-core";

import { RowCard } from "./card-pieces";

// Walk of #437: a day whose one class is the «Próxima» hero kept an empty
// white card under its title.
describe("RowCard", () => {
  it("keeps its title and draws no card without rows", async () => {
    const screen = await render(
      <RowCard label="Jueves 3 de diciembre · 1 clase" testID="card">
        {[]}
      </RowCard>,
    );

    expect(screen.getByText("Jueves 3 de diciembre · 1 clase")).toBeOnTheScreen();
    expect(screen.queryByTestId("card")).toBeNull();
  });

  // E-D19, E-D23, E-D31, E-N05: some groups carry their title in small
  // capitals inside the block, under its first line.
  it("draws a heading inside the block, over its first row", async () => {
    const screen = await render(
      <RowCard heading="El equipo" testID="card">
        <Text key="a" variant="titulo-fila">
          Uno
        </Text>
      </RowCard>,
    );

    const heading = within(screen.getByTestId("card")).getByRole("header", { name: "El equipo" });
    expect(heading).toHaveStyle({
      fontSize: 14,
      paddingBottom: 4,
      paddingTop: 14,
      textTransform: "uppercase",
    });
    expect(screen.getAllByTestId("row-card-hairline")).toHaveLength(1);
  });

  it("leaves out the line under a heading that has none (E-F13, E-P01)", async () => {
    const screen = await render(
      <RowCard heading="Cómo funciona" headingLine={false} headingRoom={2} testID="card">
        <Text key="a" variant="titulo-fila">
          Uno
        </Text>
      </RowCard>,
    );

    expect(screen.getByRole("header", { name: "Cómo funciona" })).toHaveStyle({ paddingBottom: 2 });
    expect(screen.queryByTestId("row-card-hairline")).toBeNull();
  });

  // Redesign round 2 (list row §4, E-H01, E-K01): rows split by rosa 100
  // hairlines inset 12 from the card's sides.
  it("splits its rows by hairlines from side to side", async () => {
    const screen = await render(
      <RowCard testID="card">
        <Text key="a" variant="titulo-fila">
          Uno
        </Text>
        <Text key="b" variant="titulo-fila">
          Dos
        </Text>
      </RowCard>,
    );

    expect(screen.getByTestId("row-card-hairline")).toHaveStyle({
      backgroundColor: "#DABDB8",
      height: 1,
    });
  });
});
