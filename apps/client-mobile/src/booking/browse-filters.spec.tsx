import { render } from "@testing-library/react-native";
import { StyleSheet } from "react-native";
import { colors, shadows, textVariants } from "@pilates/mobile-core";

import { ClassTypeStrip, DayStrip, DayStripOther } from "./browse-filters";

const dates = [
  "2026-11-02",
  "2026-11-03",
  "2026-11-04",
  "2026-11-05",
  "2026-11-06",
  "2026-11-07",
  "2026-11-08",
];

// Seven 48-wide tiles and their gaps outgrow a 411-wide Android phone, so the
// last tile was clipped (MOB-074 on the emulator): they share the width now.
describe("Client day strip", () => {
  it("lets the seven days share the width instead of scrolling past the edge", async () => {
    const screen = await render(
      <DayStrip dates={dates} onSelect={jest.fn()} selected="2026-11-02" today="2026-11-02" />,
    );

    const strip = screen.getByTestId("browse-day-strip");
    expect(strip.props.horizontal).toBeUndefined();
    expect(strip).toHaveStyle({ flexDirection: "row", flexGrow: 0, flexShrink: 0 });
    for (const date of dates) {
      expect(screen.getByTestId(`browse-day-${date}`)).toHaveStyle({ flex: 1, minWidth: 0 });
    }
  });

  // Kit `tira-de-dias` (audit row 25, 03T): every day is a white tile with the
  // disc shadow, chosen or not, so it reads on the tablet's white list panel.
  it("draws every day on a white tile with the disc shadow", async () => {
    const screen = await render(
      <DayStrip dates={dates} onSelect={jest.fn()} selected="2026-11-02" today="2026-11-02" />,
    );

    for (const date of dates.filter((date) => date !== "2026-11-02")) {
      expect(screen.getByTestId(`browse-day-${date}`)).toHaveStyle({
        backgroundColor: colors.card,
        ...shadows.disc,
      });
    }
  });

  // C03 (audit CB-03): the day number is titulo-lista (Lora 18) on a 58 pt
  // tile, with 6 pt between tiles; a later day picked in «Otra» matches.
  it("draws the day number in titulo-lista on 58 pt tiles six points apart", async () => {
    const screen = await render(
      <DayStrip dates={dates} onSelect={jest.fn()} selected="2026-11-02" today="2026-11-02" />,
    );

    expect(screen.getByText("3")).toHaveStyle(textVariants["titulo-seccion"]);
    expect(screen.getByTestId("browse-day-2026-11-03")).toHaveStyle({
      minHeight: 58,
      paddingVertical: 6,
    });
    expect(StyleSheet.flatten(screen.getByTestId("browse-day-2026-11-03").props.style).height).toBe(
      undefined,
    );
    expect(screen.getByTestId("browse-day-strip")).toHaveStyle({ gap: 6 });
  });

  it("draws a later day picked in «Otra» in titulo-lista", async () => {
    const screen = await render(
      <DayStripOther accessibilityLabel="Otra" label="14" onPress={jest.fn()} selected />,
    );

    expect(screen.getByText("14")).toHaveStyle(textVariants["titulo-seccion"]);
  });
});

describe("Class Type chips", () => {
  const options = [
    { id: "all", label: "Todas" },
    { id: "mat", label: "Mat Pilates" },
  ];

  // C03: the strip leaves the column and is cut by the screen, not by its margin.
  it("run to the screen's edges and start in line with the column", async () => {
    const screen = await render(
      <ClassTypeStrip onSelect={jest.fn()} options={options} selected="all" />,
    );
    const strip = screen.getByTestId("browse-class-type-strip");

    expect(strip).toHaveStyle({ marginHorizontal: -16 });
    expect(StyleSheet.flatten(strip.props.contentContainerStyle)).toMatchObject({
      paddingHorizontal: 16,
    });
  });

  it("stay in the column when a tablet wraps them", async () => {
    const screen = await render(
      <ClassTypeStrip onSelect={jest.fn()} options={options} selected="all" wrap />,
    );

    expect(screen.getByTestId("browse-class-type-strip")).not.toHaveStyle({
      marginHorizontal: -16,
    });
  });
});
