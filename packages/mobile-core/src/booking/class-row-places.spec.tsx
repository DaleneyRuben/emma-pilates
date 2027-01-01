import { fireEvent, render } from "@testing-library/react-native";

import { ClassRow, NextClassHero } from "./class-card";

const at = (x: number) => ({ nativeEvent: { layout: { height: 20, width: 120, x, y: 0 } } });

// Rule R05 (owner, 2027-01-01): the hour and the class whole, the places where they fit.
describe("a class row's places", () => {
  it("line up with the words once they wrap under them", async () => {
    const screen = await render(
      <ClassRow note="quedan 2 lugares" places="6/8 reservas" time="18:00" title="Mat Pilates" />,
    );
    const places = screen.getByTestId("class-row-places");

    await fireEvent(places, "layout", at(94));
    expect(places).toHaveStyle({ alignItems: "flex-end" });
    await fireEvent(places, "layout", at(0));
    expect(places).toHaveStyle({ alignItems: "flex-start" });
  });

  it("let the quiet line run under a tag, but not once the tag is under it", async () => {
    const screen = await render(
      <ClassRow detail="Emma Vargas · 1 en espera" end={<></>} time="09:00" title="Reformer" />,
    );
    const detail = screen.getByText("Emma Vargas · 1 en espera");

    expect(detail).toHaveStyle({ marginRight: -56 });
    await fireEvent(screen.getByTestId("class-row-end"), "layout", at(0));
    expect(detail).not.toHaveStyle({ marginRight: -56 });
  });

  it("go under «Próxima» on the card when both do not fit", async () => {
    const screen = await render(
      <NextClassHero
        eyebrow="Próxima"
        places="7/8 reservas · queda 1 lugar"
        placesPill
        title="16:00 · Reformer"
      />,
    );

    expect(screen.getByTestId("next-class-hero-top")).toHaveStyle({ flexWrap: "wrap" });
  });
});
