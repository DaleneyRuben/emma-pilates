import { formatListDate } from "@pilates/api-contracts";

import { payPeriodHeading } from "./pay-period-heading";

// Audit E13 (E-M01): «dom 1 nov – mar 17 nov» never breaks inside a date.
describe("payPeriodHeading", () => {
  it("keeps each date whole, breaking only at the dash", () => {
    const { heading, label } = payPeriodHeading({
      periodEnd: "2026-11-18",
      periodStart: "2026-11-01",
    });

    const first = formatListDate("2026-11-01");
    const last = formatListDate("2026-11-17");
    expect(heading).toBe(`${first.replace(/ /g, " ")} – ${last.replace(/ /g, " ")}`);
    expect(heading).not.toMatch(/\d nov/);
    expect(label).toBe(`Liquidación del ${first} – ${last}`);
  });

  it("names a whole month by its heading", () => {
    expect(
      payPeriodHeading({ periodEnd: "2026-11-01", periodStart: "2026-10-01" }).heading,
    ).toMatch(/^Octubre 2026$/);
  });
});
