import {
  describePlanCardLabel,
  describePlanTerms,
  describeValidity,
  describeWeeklyCap,
} from "./plan-terms";

// booking ADR-0005: every copy says days, never months, about validity.
describe("plan terms", () => {
  it("states the validity in days", () => {
    expect(describeValidity(30)).toBe("Válido por 30 días");
    expect(describeValidity(90)).toBe("Válido por 90 días");
  });

  it("states the Weekly Cap only when the Plan has one", () => {
    expect(describeWeeklyCap(3)).toBe("Hasta 3 clases por semana");
    expect(describeWeeklyCap(null)).toBeNull();
  });

  // booking ADR-0016: no Weekly Cap, so the line never carries one.
  it("joins the classes and the days on one line", () => {
    expect(describePlanTerms({ classAllowance: 1, durationDays: 30 })).toBe(
      "1 clase · válido por 30 días",
    );
    // An older Plan still carrying a cap reads the same.
    const capped = { classAllowance: 16, durationDays: 60, weeklyClassCap: 3 };
    expect(describePlanTerms(capped)).toBe("16 clases · válido por 60 días");
  });

  it("names the price, and the list price when shown, in the plan card label", () => {
    expect(describePlanCardLabel({ name: "Paquete de 12 clases", priceCentavos: 78_000 })).toBe(
      "Paquete de 12 clases, Bs 780",
    );
    expect(
      describePlanCardLabel({
        name: "Paquete de 8 clases",
        priceCentavos: 47_600,
        listPriceCentavos: 56_000,
      }),
    ).toBe("Paquete de 8 clases, Bs 476, antes Bs 560");
  });
});
