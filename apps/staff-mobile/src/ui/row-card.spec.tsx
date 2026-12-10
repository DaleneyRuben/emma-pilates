import { render } from "@testing-library/react-native";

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

  // Redesign round 2 (list row §4, E-H01, E-K01): rows split by rosa 100
  // hairlines inset 12 from the card's sides.
  it("splits its rows by hairlines inset 12", async () => {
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
      backgroundColor: "#F9E7DF",
      height: 1,
      marginHorizontal: 12,
    });
  });
});
