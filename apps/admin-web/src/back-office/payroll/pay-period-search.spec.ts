import { otherPeriodSearch } from "./pay-period-search";

// FIX-084 (Sueldos B): «Otro período», by the day.
describe("Sueldos' Otro período", () => {
  it("pays up to yesterday inside the open month", () => {
    expect(otherPeriodSearch({ month: "2026-11" }, "2026-11-18")).toEqual({
      month: "2026-11",
      period: "range",
      from: "2026-11-01",
      to: "2026-11-17",
    });
  });

  it("opens the whole month on its 1st, when nothing in it is over", () => {
    expect(otherPeriodSearch({ month: "2026-11" }, "2026-11-01")).toEqual({
      month: "2026-11",
      period: "range",
      from: "2026-11-01",
      to: "2026-11-30",
    });
  });

  it("opens a past month as a whole range", () => {
    expect(otherPeriodSearch({ month: "2026-09" }, "2026-11-18")).toEqual({
      month: "2026-09",
      period: "range",
      from: "2026-09-01",
      to: "2026-09-30",
    });
  });
});
