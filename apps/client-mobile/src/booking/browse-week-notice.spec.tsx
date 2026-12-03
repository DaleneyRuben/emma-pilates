import { render, within } from "@testing-library/react-native";

import { WeekNotice } from "./browse-week-notice";

const hidden = { includeHiddenElements: true };

describe("WeekNotice on the tablet band", () => {
  // Audit CB-02 (03T Reservar Horizontal, 03Tc): the band's aviso is a white
  // pill padded 10/16 with the 18 pt calendar and the whole line in 14/600.
  it("draws the pill at the boards' 10/16 padding", async () => {
    const screen = await render(
      <WeekNotice classesLeft={3} pill selectedDate="2026-11-30" today="2026-11-18" />,
    );

    const notice = screen.getByTestId("browse-week-notice");
    expect(notice).toHaveStyle({
      backgroundColor: "#FFFBFB",
      borderRadius: 999,
      paddingHorizontal: 16,
      paddingVertical: 10,
    });
    expect(within(notice).getByTestId("glyph-calendar", hidden)).toHaveProp("width", 18);
    expect(within(notice).getByText("Esa semana te quedan 3 clases")).toHaveStyle({
      fontFamily: "WorkSans_600SemiBold",
      fontSize: 14,
    });
  });
});
