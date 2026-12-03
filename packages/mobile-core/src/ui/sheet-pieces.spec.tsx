import { render } from "@testing-library/react-native";

import { SheetFact } from "./sheet-pieces";

const hidden = { includeHiddenElements: true };

// The facts of a confirmation sheet, drawn as rows with icon discs and no card
// (C05c, E-N02 with 40 pt discs; E-D24 with 36 pt discs and cuerpo words).
describe("SheetFact", () => {
  it("draws a 40 pt rosa 100 disc, a 20 pt glyph and the line in 14/600", async () => {
    const screen = await render(<SheetFact icon="calendar" note="Daniela · Centro" text="Mat" />);

    expect(screen.getByTestId("sheet-fact")).toHaveStyle({ gap: 12, minHeight: 44 });
    expect(screen.getByTestId("sheet-fact-disc")).toHaveStyle({
      backgroundColor: "#F9E7DF",
      borderRadius: 20,
      height: 40,
      width: 40,
    });
    expect(screen.getByTestId("glyph-calendar", hidden)).toHaveProp("width", 20);
    expect(screen.getByText("Mat")).toHaveStyle({ fontSize: 14 });
    expect(screen.getByText("Daniela · Centro")).toHaveStyle({ fontSize: 13 });
  });

  it("draws the small fact as a 36 pt disc, an 18 pt glyph and cuerpo words", async () => {
    const screen = await render(<SheetFact icon="clock" size="small" text="Durante 30 minutos" />);

    expect(screen.getByTestId("sheet-fact-disc")).toHaveStyle({ height: 36, width: 36 });
    expect(screen.getByTestId("glyph-clock", hidden)).toHaveProp("width", 18);
    expect(screen.getByText("Durante 30 minutos")).toHaveStyle({ fontSize: 15 });
  });
});
