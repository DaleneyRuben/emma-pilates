import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { colors } from "../ui/tokens";
import { StartDateChooser, StartDateStrip, wholeDayWidth } from "./start-date-chooser";
import { startDateOptions } from "./start-date-options";

// C09 (Detalle del plan) and S10 (Registrar pago) on v2: «Fecha de inicio» is
// the section title, once, and the days are 60-high Lino tiles with the day in
// Lora, the chosen one in Palo de rosa. The MOB-074 walk read the title twice
// (the client app's own title over the chooser's caption) on v1 bordered chips.
describe("StartDateChooser", () => {
  async function renderChooser() {
    return render(
      <StartDateChooser
        onSelect={jest.fn()}
        openingDate={null}
        selected="2026-11-02"
        startDateLimitDays={6}
        today="2026-11-02"
      />,
    );
  }

  it("names the choice once, as a section title", async () => {
    const screen = await renderChooser();

    expect(screen.getAllByText("Fecha de inicio")).toHaveLength(1);
    expect(screen.getByRole("header", { name: "Fecha de inicio" })).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 20,
    });
  });

  it("draws the days as white tiles with the card shadow (redesign C09)", async () => {
    const screen = await renderChooser();

    expect(screen.getByTestId("start-date-2026-11-03")).toHaveStyle({
      backgroundColor: colors.card,
      borderRadius: 14,
      minHeight: 60,
      minWidth: 50,
    });
    expect(screen.getByTestId("start-date-2026-11-02")).toHaveStyle({
      backgroundColor: colors.primary,
    });
    expect(screen.getByText("3")).toHaveStyle({
      fontFamily: "FiraSans_600SemiBold",
      fontSize: 17,
    });
  });

  // C09: the days are cut by the phone's edge, not by the page's side margin.
  it("runs to the screen's edges on a phone, its first day in line with the page", async () => {
    const screen = await renderChooser();
    const strip = screen.getByTestId("start-date-chooser");

    expect(strip).toHaveStyle({ marginHorizontal: -16 });
    expect(StyleSheet.flatten(strip.props.contentContainerStyle)).toMatchObject({
      paddingHorizontal: 16,
    });
  });

  // Staff pick E3 C: Registrar pago titles the days «Empieza» and notes the
  // current Plan's end beside the title.
  it("takes another title and a note beside it", async () => {
    const screen = await render(
      <StartDateStrip
        aside="el actual vence el lun 8 feb"
        onSelect={jest.fn()}
        options={startDateOptions({
          today: "2026-11-02",
          startDateLimitDays: 3,
          openingDate: null,
        })}
        selected="2026-11-02"
        title="Empieza"
      />,
    );

    expect(screen.getByRole("header", { name: "Empieza" })).toBeOnTheScreen();
    expect(screen.queryByText("Fecha de inicio")).toBeNull();
    expect(screen.getByText("el actual vence el lun 8 feb")).toBeOnTheScreen();
  });
});

// UI audit, CLI-010: on a tablet the strip ends with a whole day.
describe("wholeDayWidth", () => {
  it.each([300, 377, 560, 834])("fills a row of %d with whole days of 50 or more", (row) => {
    const width = wholeDayWidth(row);
    const days = (row + 6) / (width + 6);

    expect(days).toBeCloseTo(Math.round(days), 5);
    expect(width).toBeGreaterThanOrEqual(50);
  });
});
