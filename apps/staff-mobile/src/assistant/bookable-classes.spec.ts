import { addCivilDays, boliviaCivilDate } from "@pilates/mobile-core";

import { subscription } from "./assistant-fixtures";
import { canJoinWaitlist, classesLeftLabel } from "./bookable-classes";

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

// booking CONTEXT.md, Waitlist: an active Plan whose dates include the class,
// whatever it has left.
describe("canJoinWaitlist", () => {
  const today = boliviaCivilDate(new Date());
  const classStartsAt = `${addCivilDays(today, 5)}T15:00:00.000Z`;
  const view = (endsIn: number, more: object = {}, status = "active") =>
    ({
      status,
      subscription: {
        ...subscription,
        remainingClassAllowance: 0,
        startsOn: addCivilDays(today, -10),
        endsOn: addCivilDays(today, endsIn),
        ...more,
      },
    }) as Parameters<typeof canJoinWaitlist>[0];

  it("takes her with no classes left while her Plan covers the class", () => {
    expect(canJoinWaitlist(view(5), classStartsAt)).toBe(true);
  });

  it.each([0, 3])("refuses her when her Plan ends before the class, %s classes left", (left) => {
    expect(canJoinWaitlist(view(4, { remainingClassAllowance: left }), classStartsAt)).toBe(false);
  });

  it("refuses her with no active Plan, or not read yet", () => {
    expect(canJoinWaitlist(view(5, {}, "expired"), classStartsAt)).toBe(false);
    expect(canJoinWaitlist(undefined, classStartsAt)).toBe(false);
  });

  it("refuses her once her Guest Pass is used", () => {
    const guestPass = { usedClassStartsAt: "2026-09-12T15:00:00.000Z" };
    expect(canJoinWaitlist(view(5, { guestPass }), classStartsAt)).toBe(false);
  });
});
