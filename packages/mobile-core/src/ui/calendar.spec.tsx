import { fireEvent, render, within } from "@testing-library/react-native";
import { StyleSheet } from "react-native";

import { Calendar } from "./calendar";

// DES-015 (follow-up 259): the month calendar, Monday first, a range drawn
// from its first to its last day, off days still tappable so a screen can
// say why they are off.
describe("Calendar", () => {
  const base = {
    firstMonth: "2026-11",
    lastMonth: "2027-01",
    today: "2026-11-08",
    rangeStart: null,
    rangeEnd: null,
    isOff: (day: string) => day < "2026-11-08",
    onPressDay: jest.fn(),
  };

  it("draws the month Monday first and names each day", async () => {
    const screen = await render(<Calendar {...base} />);

    expect(screen.getByRole("header", { name: "Noviembre 2026" })).toBeOnTheScreen();
    // The weekday letters are visual only, hidden from screen readers.
    expect(screen.getAllByText("M", { includeHiddenElements: true })).toHaveLength(2);
    expect(screen.queryByText("M")).toBeNull();
    // 1 November 2026 is a Sunday: six blanks before it.
    expect(screen.getAllByTestId("calendar-blank")).toHaveLength(6);
    expect(screen.getByRole("button", { name: "dom 8 de noviembre, hoy" })).toBeOnTheScreen();
    expect(
      screen.getByRole("button", { name: "sáb 7 de noviembre, no disponible" }),
    ).toBeOnTheScreen();
  });

  // Follow-up 347 (E-C18b): the days allowed may start months before the one shown.
  it("opens on the month it is given, between the allowed ones", async () => {
    const screen = await render(<Calendar {...base} initialMonth="2026-12" />);

    expect(screen.getByRole("header", { name: "Diciembre 2026" })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Mes anterior" }));
    expect(screen.getByRole("header", { name: "Noviembre 2026" })).toBeOnTheScreen();
  });

  it("reports a tap on any day, off days included", async () => {
    const onPressDay = jest.fn();
    const screen = await render(<Calendar {...base} onPressDay={onPressDay} />);

    await fireEvent.press(screen.getByRole("button", { name: "lun 16 de noviembre" }));
    await fireEvent.press(
      screen.getByRole("button", { name: "sáb 7 de noviembre, no disponible" }),
    );

    expect(onPressDay).toHaveBeenNthCalledWith(1, "2026-11-16");
    expect(onPressDay).toHaveBeenNthCalledWith(2, "2026-11-07");
  });

  it("marks the range and moves between the allowed months", async () => {
    const screen = await render(
      <Calendar {...base} rangeEnd="2026-11-22" rangeStart="2026-11-16" />,
    );

    expect(screen.getByRole("button", { name: "lun 16 de noviembre" })).toHaveProp(
      "accessibilityState",
      expect.objectContaining({ selected: true }),
    );
    expect(screen.getByRole("button", { name: "jue 19 de noviembre" })).toHaveProp(
      "accessibilityState",
      expect.objectContaining({ selected: true }),
    );
    expect(screen.getByRole("button", { name: "Mes anterior" })).toBeDisabled();

    await fireEvent.press(screen.getByRole("button", { name: "Mes siguiente" }));
    await fireEvent.press(screen.getByRole("button", { name: "Mes siguiente" }));
    expect(screen.getByRole("header", { name: "Enero 2027" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Mes siguiente" })).toBeDisabled();
  });

  // Item 12 (owner, Android tablet): today picked as the first day kept today's
  // rosa ring and its digit vanished on the filled circle. Selected wins over today.
  it.each([
    ["the first day of a range", "2026-11-10"],
    ["a single day", null],
  ])("keeps today's number white when it is %s", async (_, rangeEnd) => {
    const screen = await render(<Calendar {...base} />);
    expect(within(screen.getByTestId("calendar-day-2026-11-08")).getByText("8")).toHaveStyle({
      color: "#4A4A4A",
    });

    await screen.rerender(<Calendar {...base} rangeEnd={rangeEnd} rangeStart="2026-11-08" />);

    const today = within(screen.getByTestId("calendar-day-2026-11-08"));
    expect(today.getByText("8")).toHaveStyle({ color: "#FFFDFA" });
    expect(today.getByTestId("calendar-dot")).toHaveStyle({
      backgroundColor: "#93615D",
      borderWidth: 0,
    });
  });

  // C12i, 12Ti: a Marfil band between two thin lines joins the two
  // filled days, starting and ending at the middle of their circles.
  it("draws the chosen range as a band between two lines", async () => {
    const screen = await render(
      <Calendar
        firstMonth="2026-12"
        isOff={() => false}
        lastMonth="2026-12"
        onPressDay={jest.fn()}
        rangeEnd="2026-12-13"
        rangeStart="2026-12-07"
        today="2026-12-01"
      />,
    );

    // The circles stand 1 pt over and under the 42 pt band, as on the boards.
    const inside = within(screen.getByTestId("calendar-day-2026-12-09"));
    expect(inside.getByTestId("calendar-band")).toHaveStyle({
      bottom: 0,
      top: 0,
      backgroundColor: "#FAF7F2",
      borderBottomWidth: 1,
      borderColor: "#DABDB8",
      borderTopWidth: 1,
    });
    const start = within(screen.getByTestId("calendar-day-2026-12-07"));
    expect(start.getByTestId("calendar-band-half")).toHaveStyle({
      bottom: 0,
      top: 0,
      backgroundColor: "#FAF7F2",
      left: "50%",
      right: 0,
    });
    const end = within(screen.getByTestId("calendar-day-2026-12-13"));
    expect(end.getByTestId("calendar-band-half")).toHaveStyle({ left: 0, right: "50%" });
    expect(end.getByTestId("calendar-dot")).toHaveStyle({ backgroundColor: "#93615D" });
  });

  it("draws no band for one chosen day", async () => {
    const screen = await render(
      <Calendar
        firstMonth="2026-12"
        isOff={() => false}
        lastMonth="2026-12"
        onPressDay={jest.fn()}
        rangeEnd={null}
        rangeStart="2026-12-07"
        today="2026-12-01"
      />,
    );

    expect(screen.queryByTestId("calendar-band-half")).toBeNull();
  });

  // C12i, E-D32, E-N11: the boards draw ‹ › straight on the card.
  it("draws the month arrows bare, with no square behind them", async () => {
    const screen = await render(<Calendar {...base} />);

    for (const name of ["Mes anterior", "Mes siguiente"]) {
      const arrow = screen.getByRole("button", { name });
      expect(arrow).toHaveStyle({ height: 44, width: 44 });
      expect(StyleSheet.flatten(arrow.props.style)).not.toHaveProperty("backgroundColor");
    }
  });
});
