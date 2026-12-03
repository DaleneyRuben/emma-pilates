import { render } from "@testing-library/react-native";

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
});
