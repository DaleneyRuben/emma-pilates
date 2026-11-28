import { fireEvent, render } from "@testing-library/react-native";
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

  it("gives every day and initial a seventh of the measured width", async () => {
    const screen = await open();

    await fireEvent(screen.getByTestId("calendar-grid"), "layout", {
      nativeEvent: { layout: { x: 0, y: 0, width: 280, height: 300 } },
    });

    for (const id of ["calendar-day-2026-11-01", "calendar-day-2026-11-28"]) {
      expect(StyleSheet.flatten(screen.getByTestId(id).props.style).width).toBe(40);
    }
    expect(StyleSheet.flatten(screen.getAllByTestId("calendar-blank")[0].props.style).width).toBe(
      40,
    );
    // Sunday 1 Nov 2026 follows six blanks, so it sits under «D».
    expect(screen.getAllByTestId("calendar-blank")).toHaveLength(6);
  });
});
