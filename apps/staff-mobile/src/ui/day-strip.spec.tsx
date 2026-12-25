import { render } from "@testing-library/react-native";
import { textVariants } from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import { DayStrip, DayStripAction } from "./day-strip";

const dates = [
  "2026-11-23",
  "2026-11-24",
  "2026-11-25",
  "2026-11-26",
  "2026-11-27",
  "2026-11-28",
  "2026-11-29",
];
const noop = () => undefined;

// Kit `tira-de-dias` (E-H01, E-I04, audit SF-03): the day number is
// titulo-lista (Lora 18) on a 58 pt tile padded 6 pt; the counts of the
// agenda's week card do not stretch the tile past what they need.
describe("Staff day strip", () => {
  it("draws the day number in titulo-lista on 58 pt tiles", async () => {
    const screen = await render(
      <DayStrip
        dates={dates}
        onSelect={noop}
        selected="2026-11-23"
        testIDPrefix="day"
        today="2026-11-23"
      />,
    );

    expect(screen.getByText("24")).toHaveStyle(textVariants["titulo-seccion"]);
    expect(screen.getByTestId("day-2026-11-24")).toHaveStyle({
      gap: 1,
      minHeight: 58,
      paddingVertical: 6,
    });
  });

  it("keeps the 58 pt tile under the day counts", async () => {
    const screen = await render(
      <DayStrip
        counts={{ "2026-11-24": 2 }}
        dates={dates}
        onSelect={noop}
        selected="2026-11-23"
        testIDPrefix="day"
        today="2026-11-23"
      />,
    );

    expect(StyleSheet.flatten(screen.getByTestId("day-2026-11-24").props.style).minHeight).toBe(58);
  });

  // E-D12 draws Cancelar una clase's tiles 60 pt high, padded 5 pt.
  it("draws the taller tiles of Cancelar una clase", async () => {
    const screen = await render(
      <DayStrip
        dates={dates}
        onSelect={noop}
        outlined
        selected="2026-11-23"
        tall
        testIDPrefix="day"
        today="2026-11-23"
      />,
    );

    expect(screen.getByTestId("day-2026-11-24")).toHaveStyle({
      minHeight: 60,
      paddingVertical: 5,
    });
    // Audit SC-19 (E-D12, E-D12e): its tira-de-dias is 4 pt between tiles.
    expect(screen.getByTestId("day-strip")).toHaveStyle({ gap: 4 });
  });

  // E-D12e (audit SC-19): a later day picked through «Otra» shows its number
  // in titulo-lista, like the other days; «Otra» itself stays pastilla.
  it("draws a picked later day's number in titulo-lista", async () => {
    const picked = await render(
      <DayStripAction accessibilityLabel="Otra fecha" label="4" onPress={noop} selected />,
    );
    expect(picked.getByText("4")).toHaveStyle(textVariants["titulo-seccion"]);

    const other = await render(
      <DayStripAction accessibilityLabel="Otra fecha" label="Otra" onPress={noop} />,
    );
    expect(other.getByText("Otra")).toHaveStyle(textVariants.pastilla);
  });

  // E-D12, E-D13, E-D12aT: «Otra» is a white tile like the days, no outline.
  it("draws «Otra» as a white tile without an outline", async () => {
    const other = await render(
      <DayStripAction
        accessibilityLabel="Otra fecha"
        label="Otra"
        onPress={noop}
        testID="other-day"
      />,
    );
    expect(other.getByTestId("other-day")).toHaveStyle({
      backgroundColor: "#FFFDFA",
      borderWidth: 0,
    });
  });

  // ST-NUTRI-AGENDA: the nutritionist's week counts evaluations, not classes.
  it("reads each day's count in the given unit", async () => {
    const screen = await render(
      <DayStrip
        counts={{ "2026-11-23": 1, "2026-11-24": 3, "2026-11-25": 0 }}
        dates={dates}
        onSelect={noop}
        selected="2026-11-23"
        testIDPrefix="day"
        today="2026-11-23"
        unit={["evaluación", "evaluaciones"]}
      />,
    );

    expect(screen.getByRole("button", { name: "Hoy 23, 1 evaluación" })).toBeOnTheScreen();
    expect(screen.getByLabelText(/24, 3 evaluaciones$/)).toBeOnTheScreen();
    expect(screen.getByLabelText(/25, sin evaluaciones$/)).toBeOnTheScreen();
  });
});
