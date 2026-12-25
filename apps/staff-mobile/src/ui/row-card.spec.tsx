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

  // E-D19, E-D23, E-D31, E-N05: some groups carry their title inside the block,
  // with no line under it (follow-up 370).
  it("draws a heading inside the block, over its first row", async () => {
    const screen = await render(
      <RowCard heading="El equipo" testID="card">
        <Text key="a" variant="titulo-fila">
          Uno
        </Text>
      </RowCard>,
    );

    const heading = within(screen.getByTestId("card")).getByRole("header", { name: "El equipo" });
    expect(heading).toHaveStyle({ fontSize: 20, paddingBottom: 4, paddingTop: 14 });
    expect(screen.queryByTestId("row-card-hairline")).toBeNull();
  });

  it("draws one soft line between its rows", async () => {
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
      backgroundColor: "#EADAD6",
      height: 1,
    });
  });
});
