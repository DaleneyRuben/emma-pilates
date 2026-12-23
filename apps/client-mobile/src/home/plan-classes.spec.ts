import { planCount } from "./plan-classes";

const plan = { originalClassAllowance: 8, remainingClassAllowance: 5 };

describe("planCount", () => {
  it.each(["active", "expiring_soon"] as const)("counts what is left of a Plan %s", (status) => {
    expect(planCount(plan, status)).toEqual({ breakdown: null, left: 5, of: 8 });
  });

  it("counts the extra classes with the Plan's own while it runs", () => {
    expect(planCount({ ...plan, extraClasses: 2 }, "active")).toEqual({
      breakdown: "5 del plan + 2 de regalo",
      left: 7,
      of: 10,
    });
  });

  it("leaves nothing on an expired Plan, whatever she did not use", () => {
    expect(planCount({ ...plan, extraClasses: 2 }, "expired")).toEqual({
      breakdown: null,
      left: 0,
      of: 8,
    });
  });
});
