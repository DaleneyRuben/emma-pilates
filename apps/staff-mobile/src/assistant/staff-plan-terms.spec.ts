import { staffPlanPrice, staffPlanValidity } from "./staff-plan-terms";

// E-P01 / E-P02: the staff sale names the class count in the Plan's name, so
// the card says only how long it lasts and the hero only its list price.
describe("staff plan terms", () => {
  it("says how long the Plan lasts, in days", () => {
    expect(staffPlanValidity({ durationDays: 30 })).toBe("Válido 30 días");
    expect(staffPlanValidity({ durationDays: 90 })).toBe("Válido 90 días");
    expect(staffPlanValidity({ durationDays: 1 })).toBe("Válido 1 día");
  });

  it("names the list price, or the price when there is no list price", () => {
    expect(staffPlanPrice({ priceCentavos: 47_600, listPriceCentavos: 56_000 })).toBe(
      "Precio · Bs 560",
    );
    expect(staffPlanPrice({ priceCentavos: 8_500 })).toBe("Precio · Bs 85");
  });
});
