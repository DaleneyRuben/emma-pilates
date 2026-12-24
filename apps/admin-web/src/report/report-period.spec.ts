import {
  changeLine,
  comparedMonths,
  isOneMonth,
  periodOf,
  periodRange,
} from "./report-period";

// FIX-091 (W5 B): the period chips and the month against the one before.
describe("the report's period", () => {
  it("turns each chip into a range that ends today", () => {
    expect(periodRange("month", "2026-02-10")).toEqual({
      from: "2026-02-01",
      to: "2026-02-10",
    });
    expect(periodRange("quarter", "2026-02-10")).toEqual({
      from: "2025-12-01",
      to: "2026-02-10",
    });
    expect(periodRange("half", "2026-02-10")).toEqual({
      from: "2025-09-01",
      to: "2026-02-10",
    });
  });

  it("names the chip a range matches, and none for a chosen range", () => {
    const today = "2026-11-19";
    expect(periodOf({ from: "2026-11-01", to: today }, today)).toBe("month");
    expect(periodOf({ from: "2026-09-01", to: today }, today)).toBe("quarter");
    expect(periodOf({ from: "2026-06-01", to: today }, today)).toBe("half");
    expect(
      periodOf({ from: "2026-11-01", to: "2026-11-18" }, today),
    ).toBeUndefined();
  });

  it("compares the month the range ends in with the whole month before", () => {
    expect(comparedMonths("2026-11-19")).toEqual({
      current: { month: "2026-11", from: "2026-11-01", to: "2026-11-19" },
      previous: { month: "2026-10", from: "2026-10-01", to: "2026-10-31" },
    });
    expect(comparedMonths("2026-03-31").previous).toEqual({
      month: "2026-02",
      from: "2026-02-01",
      to: "2026-02-28",
    });
    expect(comparedMonths("2026-01-05").previous).toEqual({
      month: "2025-12",
      from: "2025-12-01",
      to: "2025-12-31",
    });
  });

  it("says how much more or less came in than the month before", () => {
    expect(changeLine(674_000, 601_000, "2026-10")).toBe(
      "12 % más que en octubre.",
    );
    expect(changeLine(570_950, 601_000, "2026-10")).toBe(
      "5 % menos que en octubre.",
    );
    expect(changeLine(601_000, 601_000, "2026-10")).toBe(
      "Igual que en octubre.",
    );
    // 3-A10-11: not the same, though it rounds to 0 %.
    expect(changeLine(602_000, 601_000, "2026-10")).toBeNull();
    expect(changeLine(674_000, 0, "2026-10")).toBeNull();
  });
});

describe("isOneMonth", () => {
  const today = "2026-12-24";
  it.each([
    ["2026-12-01", "2026-12-24", true],
    ["2026-10-01", "2026-10-31", true],
    ["2026-12-01", "2026-12-23", false],
    ["2026-10-01", "2026-10-15", false],
    ["2026-10-05", "2026-10-31", false],
    ["2026-10-01", "2026-12-24", false],
    ["2026-10-01", "2026-11-30", false],
  ])("says of %s to %s: %s", (from, to, expected) => {
    expect(isOneMonth({ from, to }, today)).toBe(expected);
  });
});
