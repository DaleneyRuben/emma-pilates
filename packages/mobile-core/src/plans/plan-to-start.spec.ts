import { bookingOpensOn, planToStart } from "./plan-to-start";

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
