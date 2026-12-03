import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { PersonRow } from "./person-row";

type Element = ReturnType<Awaited<ReturnType<typeof render>>["getByText"]>;

/** The nearest ancestor with a width: the initials' disc. */
function discOf(node: Element) {
  let current: Element | null = node;
  while (current !== null && StyleSheet.flatten(current.props.style)?.width === undefined) {
    current = current.parent;
  }
  return current!;
}

// Audit E6 (E-D02a): Pagos pendientes' quiet line keeps its time on a second
// line instead of losing it to «…».
describe("PersonRow", () => {
  it("keeps the quiet line to one line unless asked", async () => {
    const screen = await render(<PersonRow detail="70011001 · lucia@example.com" name="Lucía" />);

    expect(screen.getByText("70011001 · lucia@example.com")).toHaveProp("numberOfLines", 1);
  });

  it("lets the quiet line take two lines", async () => {
    const screen = await render(
      <PersonRow
        amount="Bs 560"
        detail="Paquete de 8 clases · hace 34 minutos"
        detailLines={2}
        name="Lucía Fernández"
        onPress={jest.fn()}
      />,
    );

    expect(screen.getByText("Paquete de 8 clases · hace 34 minutos")).toHaveProp(
      "numberOfLines",
      2,
    );
  });

  // Board `elegida` (rule 32): on the chosen row the initials sit on a white disc.
  it("turns the chosen row's initials to a white disc", async () => {
    const screen = await render(
      <PersonRow name="Camila Rojas" onPress={jest.fn()} selected testID="row" />,
    );

    expect(screen.getByText("CR")).toHaveStyle({ color: "#93615D" });
  });

  // Audit SC-11 (E-D02a, E-D05, E-D16): the amount in Lora 18 and a 40 pt initials disc.
  it("draws the amount in titulo-lista beside a 40 pt disc", async () => {
    const screen = await render(
      <PersonRow amount="Bs 476" name="Lucía Fernández" onPress={jest.fn()} />,
    );

    expect(screen.getByText("Bs 476")).toHaveStyle({ fontFamily: "Lora_500Medium", fontSize: 18 });
    expect(discOf(screen.getByText("LF"))).toHaveStyle({ height: 40, width: 40 });
  });
});
