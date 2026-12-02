import { render } from "@testing-library/react-native";

import { SectionTitle } from "./section-title";
import { textVariants } from "./type-scale";

// Redesign (kit `sec`): a list's title in Lora 18 (`titulo-lista`) on the
// ground, with an optional count on the right, 12 above its group.
describe("SectionTitle", () => {
  it("draws a titulo-lista heading 12 above its group", async () => {
    const screen = await render(<SectionTitle testID="section-title">Qué incluye</SectionTitle>);

    const title = screen.getByText("Qué incluye");
    expect(title).toHaveStyle({ ...textVariants["titulo-lista"], color: "#93615D" });
    expect(title).toHaveProp("accessibilityRole", "header");
    expect(screen.getByTestId("section-title")).toHaveStyle({ marginBottom: 12 });
  });

  it("writes a count on the right when it has one", async () => {
    const screen = await render(
      <SectionTitle right="10 clases">Martes 1 de diciembre</SectionTitle>,
    );

    expect(screen.getByText("10 clases")).toHaveStyle(textVariants["compacto-600"]);
  });
});
