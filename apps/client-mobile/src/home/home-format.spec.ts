import { daysUntilLabel, describeAllowance, firstName, formatCivilDate } from "./home-format";

describe("Home formatting", () => {
  it("greets by first name only", () => {
    expect(firstName("Lucía Fernández")).toBe("Lucía");
    expect(firstName("  Ana ")).toBe("Ana");
  });

  it("formats Bolivia civil dates in Spanish", () => {
    expect(formatCivilDate("2026-10-11")).toBe("dom 11 oct");
    expect(formatCivilDate("2026-08-30")).toBe("dom 30 ago");
  });

  it("describes the remaining allowance out of the Plan total", () => {
    expect(describeAllowance(5, 8)).toBe("5 de 8 clases");
    expect(describeAllowance(0, 16)).toBe("0 de 16 clases");
  });
});

// Redesign C02 (owner decision 6): the next class's label says how far it is.
describe("daysUntilLabel", () => {
  it("says Hoy, Mañana or En N días", () => {
    expect(daysUntilLabel("2026-11-27", "2026-11-27")).toBe("Hoy");
    expect(daysUntilLabel("2026-11-28", "2026-11-27")).toBe("Mañana");
    expect(daysUntilLabel("2026-11-30", "2026-11-27")).toBe("En 3 días");
  });

  it("counts across a month's end", () => {
    expect(daysUntilLabel("2026-12-02", "2026-11-29")).toBe("En 3 días");
  });
});
