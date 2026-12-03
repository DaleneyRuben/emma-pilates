import { subscription } from "./assistant-fixtures";
import { classesLeftLabel } from "./bookable-classes";

// Audit E3 (E36): the class detail gives no count for a Client without a Plan.
describe("classesLeftLabel", () => {
  it("gives no count without a Plan", () => {
    expect(classesLeftLabel(null)).toBeUndefined();
    expect(classesLeftLabel(undefined)).toBeUndefined();
  });

  it("counts the Plan's classes and its extra ones", () => {
    expect(classesLeftLabel({ ...subscription, remainingClassAllowance: 0, extraClasses: 1 })).toBe(
      "1 clase disponible",
    );
    expect(classesLeftLabel({ ...subscription, remainingClassAllowance: 4, extraClasses: 0 })).toBe(
      "4 clases disponibles",
    );
  });
});
