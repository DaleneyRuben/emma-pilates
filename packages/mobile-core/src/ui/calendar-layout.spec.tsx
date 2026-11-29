import { render } from "@testing-library/react-native";
import { StyleSheet, View } from "react-native";

import { Calendar } from "./calendar";

// Test session, iPhone 17 (item 12): inside a sheet that centres its
// children, the month wrapped at 6 days a row under the 7 initials, so Sunday
// 1 Nov sat under «L». The calendar now takes the whole width it is given and
// each day is a seventh of it.
describe("Calendar layout", () => {
  const open = () =>
    render(
      <View style={{ alignItems: "center", width: 280 }}>
        <Calendar
          firstMonth="2026-11"
          isOff={() => false}
          lastMonth="2026-11"
          onPressDay={() => undefined}
          rangeEnd="2026-11-28"
          rangeStart="2026-11-28"
          today="2026-11-28"
        />
      </View>,
    );

  it("stretches to its container even when the container centres it", async () => {
    const screen = await open();

    expect(StyleSheet.flatten(screen.getByTestId("calendar").props.style)).toMatchObject({
      alignSelf: "stretch",
    });
  });

  it("gives every day and blank an equal share of its week", async () => {
    const screen = await open();

    for (const id of ["calendar-day-2026-11-01", "calendar-day-2026-11-28"]) {
      expect(StyleSheet.flatten(screen.getByTestId(id).props.style)).toMatchObject({ flex: 1 });
    }
    expect(
      StyleSheet.flatten(screen.getAllByTestId("calendar-blank")[0].props.style),
    ).toMatchObject({ flex: 1 });
    // Sunday 1 Nov 2026 follows six blanks, so it sits under «D».
    expect(screen.getAllByTestId("calendar-blank")).toHaveLength(6);
  });

  // Test session, iPhone 17: a seventh of the width still rounded a hair
  // over it there, and the wrapping grid put the 7th day on the next line.
  // Each week is its own row of exactly 7 cells, so nothing can wrap.
  it("lays the month out as week rows of exactly 7 cells", async () => {
    const screen = await open();

    const weeks = screen.getAllByTestId("calendar-week");
    // November 2026: Sunday 1 ends the first week; Monday 30 starts the sixth.
    expect(weeks).toHaveLength(6);
    for (const week of weeks) expect(week.children).toHaveLength(7);
    expect(StyleSheet.flatten(weeks[0].props.style)).toMatchObject({ flexDirection: "row" });
    expect(
      StyleSheet.flatten(screen.getByTestId("calendar-day-2026-11-01").props.style),
    ).toMatchObject({ flex: 1 });
  });
});
