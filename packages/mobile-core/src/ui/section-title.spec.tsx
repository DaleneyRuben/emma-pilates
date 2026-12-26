import { fireEvent, render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { SectionTitle } from "./section-title";
import { textVariants } from "./type-scale";

// Redesign (kit `sec`): a list's title in Lora 18 (`titulo-lista`) on the
// ground, with an optional count on the right, 12 above its group.
describe("SectionTitle", () => {
  it("draws a titulo-lista heading 12 above its group", async () => {
    const screen = await render(<SectionTitle testID="section-title">Qué incluye</SectionTitle>);

    const title = screen.getByText("Qué incluye");
    expect(title).toHaveStyle({ ...textVariants["titulo-seccion"], color: "#4A4A4A" });
    expect(title).toHaveProp("accessibilityRole", "header");
    expect(screen.getByTestId("section-title")).toHaveStyle({ marginBottom: 12 });
  });

  it("writes a count on the right when it has one", async () => {
    const screen = await render(
      <SectionTitle right="10 clases">Martes 1 de diciembre</SectionTitle>,
    );

    expect(screen.getByText("10 clases")).toHaveStyle(textVariants["compacto-600"]);
  });

  // Owner round 3, item 1 (E-N05, E-N11b): a link on the right, vertically
  // centred with the serif title, with its 44 pt tap height.
  it("holds a right link centred with the title", async () => {
    const onPress = jest.fn();
    const screen = await render(
      <SectionTitle
        action={{ label: "Pedir días libres", onPress, testID: "ask-days-off" }}
        testID="section-title"
      >
        Días libres
      </SectionTitle>,
    );

    expect(screen.getByTestId("section-title")).toHaveStyle({ alignItems: "center" });
    const link = screen.getByRole("button", { name: "Pedir días libres" });
    expect(link).toHaveStyle({ minHeight: 44 });
    expect(screen.getByText("Pedir días libres")).toHaveStyle(textVariants.enlace);
    await fireEvent.press(link);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  // 344u (E-S05): the arrow's tip ends with the lines under the title.
  it("draws the link's arrow when it has one", async () => {
    const action = { label: "Ver todas", onPress: jest.fn(), testID: "all" };
    const screen = await render(<SectionTitle action={action}>Para contactar</SectionTitle>);
    const hidden = { includeHiddenElements: true };
    expect(screen.queryByTestId("chevron", hidden)).toBeNull();

    await screen.rerender(
      <SectionTitle action={{ ...action, arrow: true }}>Para contactar</SectionTitle>,
    );
    const arrow = StyleSheet.flatten(screen.getByTestId("chevron", hidden).props.style);
    expect(arrow.marginRight).toBeLessThan(0);
  });

  it("keeps the count on the title's baseline", async () => {
    const screen = await render(
      <SectionTitle right="10 clases" testID="section-title">
        Martes
      </SectionTitle>,
    );

    expect(screen.getByTestId("section-title")).toHaveStyle({ alignItems: "baseline" });
  });
});
