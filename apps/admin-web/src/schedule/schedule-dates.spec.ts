import { mondaySchedule } from "../test/schedule-fixtures";
import { firstChangeDate } from "./schedule-dates";

// V06-11: the board opens the first class of a series with its own date.
describe("the first date a series may change", () => {
  it.each([
    ["its first class, still ahead", "2027-01-05", "2026-12-30", "2027-01-05"],
    ["its first class, today", "2026-12-30", "2026-12-30", "2026-12-30"],
    ["today, once it runs", "2026-12-01", "2026-12-30", "2026-12-30"],
  ])("is %s", (_, effectiveFrom, today, expected) => {
    expect(firstChangeDate({ ...mondaySchedule, effectiveFrom }, today)).toBe(
      expected,
    );
  });
});
