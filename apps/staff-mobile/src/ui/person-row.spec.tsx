import { render } from "@testing-library/react-native";

import { PersonRow } from "./person-row";

// Audit E6 (E-D02a): Pagos pendientes' quiet line keeps its time on a second
// line instead of losing it to «…».
describe("PersonRow", () => {
  it("lets the quiet line take two lines", async () => {
    const screen = await render(
      <PersonRow
        amount="Bs 560"
        detail="Paquete de 8 clases · hace 34 minutos"
        name="Lucía Fernández"
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByText("Paquete de 8 clases · hace 34 minutos")).toHaveProp(
      "numberOfLines",
      2,
    );
  });
});
