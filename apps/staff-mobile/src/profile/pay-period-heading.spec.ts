import { formatListDate } from "@pilates/api-contracts";

import { payPeriodHeading } from "./pay-period-heading";

const november = { periodStart: "2026-11-01", periodEnd: "2026-12-01" };
const firstHalf = { periodStart: "2026-11-01", periodEnd: "2026-11-18" };

// Audit E13 (E-M01): «dom 1 nov – mar 17 nov» never breaks inside a date.
describe("payPeriodHeading", () => {
  it("keeps each date whole, breaking only at the dash", () => {
    const { heading } = payPeriodHeading(firstHalf);

    const first = formatListDate("2026-11-01");
    const last = formatListDate("2026-11-17");
    expect(heading).toBe(`${first.replace(/ /g, "\u00a0")} – ${last.replace(/ /g, "\u00a0")}`);
    expect(heading).not.toMatch(/\d nov/);
  });

  it("names a whole month by its heading", () => {
    expect(
      payPeriodHeading({ periodEnd: "2026-11-01", periodStart: "2026-10-01" }).heading,
    ).toMatch(/^Octubre 2026$/);
  });
});

// Decision 1.4: «Liquidación» becomes «Pago» (E-M01, E-M07, E-M12a).
describe("the pay names of a period", () => {
  it("names a whole month", () => {
    expect(payPeriodHeading(november)).toMatchObject({
      label: "Pago de noviembre",
      short: "Noviembre 2026",
      hero: "Tu pago de noviembre",
      name: "Noviembre",
      classes: "Clases de noviembre",
    });
  });

  it("names part of a month by its days", () => {
    expect(payPeriodHeading(firstHalf)).toMatchObject({
      label: "Pago del 1 al 17 nov",
      short: "1 – 17 nov",
      hero: "Pago del dom 1 nov – mar 17 nov",
      name: "1 – 17 nov",
      classes: "Clases del 1 al 17 nov",
    });
  });

  it("names days across two months and a single day", () => {
    expect(payPeriodHeading({ periodStart: "2026-10-26", periodEnd: "2026-11-02" })).toMatchObject({
      label: "Pago del 26 oct al 1 nov",
      short: "26 oct – 1 nov",
    });
    expect(payPeriodHeading({ periodStart: "2026-11-03", periodEnd: "2026-11-04" })).toMatchObject({
      label: "Pago del 3 nov",
      short: "3 nov",
      hero: "Pago del mar 3 nov",
    });
  });
});
