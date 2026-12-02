import { fireEvent, render } from "@testing-library/react-native";

import { illustrations } from "./illustrations";
import { MainCard } from "./main-card";
import { textVariants } from "./type-scale";

// Redesign (kit `hero`, rule 12): the screen's one main card — eyebrow,
// serif title, lines with icons, the drawing on the right fading before the
// text, a white label bottom left and a link bottom right.
describe("MainCard", () => {
  const card = (onLink = jest.fn()) => (
    <MainCard
      eyebrow="Tu próxima clase · lun 30"
      figure={{ source: illustrations.cobraWhite, width: 200 }}
      lines={[{ icon: "pin", text: "Achumani · Daniela Ortiz" }]}
      link={{ label: "Ver mi reserva", onPress: onLink }}
      pill="En 3 días"
      testID="hero"
      title="09:00 · Mat Pilates"
    />
  );

  it("writes every text white on the gradient card", async () => {
    const screen = await render(card());

    expect(screen.getByTestId("hero")).toHaveStyle({
      backgroundColor: "#93615D",
      borderRadius: 24,
    });
    expect(screen.getByText("Tu próxima clase · lun 30")).toHaveStyle({
      ...textVariants.etiqueta,
      color: "#FFFBFB",
    });
    expect(screen.getByText("09:00 · Mat Pilates")).toHaveStyle({
      ...textVariants["titulo-seccion"],
      color: "#FFFBFB",
    });
    expect(screen.getByText("Achumani · Daniela Ortiz")).toHaveStyle({
      ...textVariants.compacto,
      color: "#FFFBFB",
    });
  });

  it("puts the label on a white rectangle and opens the link", async () => {
    const onLink = jest.fn();
    const screen = await render(card(onLink));

    expect(screen.getByTestId("hero-pill")).toHaveStyle({ backgroundColor: "#FFFBFB" });
    expect(screen.getByText("En 3 días")).toHaveStyle({ color: "#93615D" });
    await fireEvent.press(screen.getByRole("link", { name: "Ver mi reserva" }));
    expect(onLink).toHaveBeenCalledTimes(1);
  });

  it("keeps the drawing out of the screen reader and under the text", async () => {
    const screen = await render(card());

    const figure = screen.getByTestId("hero-figure", { includeHiddenElements: true });
    expect(figure).toHaveStyle({ position: "absolute", width: 200 });
    expect(figure).toHaveProp("accessibilityElementsHidden", true);
  });
});
