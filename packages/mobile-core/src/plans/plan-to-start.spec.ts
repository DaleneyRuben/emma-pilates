import { planEndBefore, bookingOpensOn, planToStart } from "./plan-to-start";

const plan = { id: "plan-1", planName: "8 clases", startsOn: "2026-12-07", endsOn: "2027-01-05" };

describe("a paid Plan that starts later", () => {
  it("is hers only when nothing is in force and it is not a free class", () => {
    expect(planToStart({ startsLater: true, subscription: plan })).toBe(plan);
    expect(planToStart({ subscription: plan })).toBeNull();
    expect(
      planToStart({
        startsLater: true,
        subscription: { ...plan, guestPass: { usedClassStartsAt: null } },
      }),
    ).toBeNull();
    expect(planToStart(null)).toBeNull();
  });

  it("opens for booking when its first day enters the booking window", () => {
    expect(bookingOpensOn("2026-12-07", 7)).toBe("2026-12-01");
  });
});

// Audit V02-05: the end date is the reason, not the classes.
describe("planEndBefore", () => {
  const today = "2026-11-25";
  const plan = {
    startsOn: "2026-10-29",
    endsOn: "2026-11-27",
    remainingClassAllowance: 5,
    extraClasses: 0,
  };
  const end = (view: Parameters<typeof planEndBefore>[0], classDay = "2026-12-01") =>
    planEndBefore(view, classDay, today);

  it("gives the last day only for a class after it", () => {
    expect(end({ subscription: plan })).toEqual({ endsOn: "2026-11-27", nextStartsOn: null });
    expect(end({ subscription: plan }, "2026-11-27")).toBeNull();
    expect(end(null)).toBeNull();
  });

  it("is not the reason when no class is left, in a free class or once it ended", () => {
    expect(end({ subscription: { ...plan, remainingClassAllowance: 0 } })).toBeNull();
    expect(
      end({ subscription: { ...plan, remainingClassAllowance: 0, extraClasses: 1 } }),
    ).not.toBeNull();
    expect(end({ subscription: { ...plan, guestPass: {} } })).toBeNull();
    expect(end({ subscription: { ...plan, endsOn: "2026-11-20" } })).toBeNull();
  });

  it("leaves a class the next Plan covers, and names its start before it", () => {
    expect(end({ subscription: plan, nextSubscription: { startsOn: "2026-11-28" } })).toBeNull();
    expect(end({ subscription: plan, nextSubscription: { startsOn: "2026-12-05" } })).toEqual({
      endsOn: "2026-11-27",
      nextStartsOn: "2026-12-05",
    });
  });
});
