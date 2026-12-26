import {
  defaultReportRange,
  monthTitle,
  monthTotals,
  reportMonths,
} from "./report-range";

describe("the report's range", () => {
  // FIX-091 (W5 B): «Este mes» is the chip the page opens on.
  it("opens on the Bolivia month so far", () => {
    expect(defaultReportRange("2026-09-24")).toEqual({
      from: "2026-09-01",
      to: "2026-09-24",
    });
    expect(defaultReportRange("2026-02-10")).toEqual({
      from: "2026-02-01",
      to: "2026-02-10",
    });
  });

  it("walks every month the range touches, even an empty one", () => {
    expect(reportMonths("2026-07-15", "2026-09-02")).toEqual([
      "2026-07",
      "2026-08",
      "2026-09",
    ]);
    expect(reportMonths("2025-12-31", "2026-01-01")).toEqual([
      "2025-12",
      "2026-01",
    ]);
  });

  it("pairs each month's income and expenses with their net", () => {
    expect(
      monthTotals(
        ["2026-08", "2026-09"],
        [{ month: "2026-09-01", totalCentavos: 50_000 }],
        [
          { month: "2026-08-01", totalCentavos: 20_000 },
          { month: "2026-09-01", totalCentavos: 80_000 },
        ],
      ),
    ).toEqual([
      {
        month: "2026-08",
        incomeCentavos: 0,
        expensesCentavos: 20_000,
        netCentavos: -20_000,
      },
      {
        month: "2026-09",
        incomeCentavos: 50_000,
        expensesCentavos: 80_000,
        netCentavos: -30_000,
      },
    ]);
  });

  it("names a month, with its year when the range crosses one", () => {
    expect(monthTitle("2026-11")).toBe("Noviembre");
    expect(monthTitle("2026-11", true)).toBe("Noviembre de 2026");
  });
});
