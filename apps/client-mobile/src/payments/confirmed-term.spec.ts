import { bookingOpensOn, confirmedTerm } from "./confirmed-term";

const active = { id: "sub-1", startsOn: "2026-12-10", endsOn: "2027-01-08" };
const renewal = { id: "sub-2", startsOn: "2027-01-09", endsOn: "2027-02-07" };

// Tester C2: Estado del pago tells a plan that starts later from one active now.
describe("confirmedTerm", () => {
  it("gives the active plan's end when the payment started it", () => {
    expect(
      confirmedTerm(
        { startsOn: "2026-12-10", subscriptionId: "sub-1" },
        active,
        null,
        "2026-12-10",
      ),
    ).toEqual({ endsOn: "2027-01-08" });
  });

  it("gives the renewal's start and end when it starts after today", () => {
    expect(
      confirmedTerm(
        { startsOn: "2027-01-09", subscriptionId: "sub-2" },
        active,
        renewal,
        "2026-12-10",
      ),
    ).toEqual({ startsOn: "2027-01-09", endsOn: "2027-02-07" });
  });

  it("never gives another plan's end to a renewal it cannot find", () => {
    expect(
      confirmedTerm(
        { startsOn: "2027-01-09", subscriptionId: "sub-3" },
        active,
        null,
        "2026-12-10",
      ),
    ).toEqual({ startsOn: "2027-01-09" });
  });

  it("falls back to the active plan's end when the payment names no start", () => {
    expect(confirmedTerm({}, active, null, "2026-12-10")).toEqual({ endsOn: "2027-01-08" });
  });
});

describe("bookingOpensOn", () => {
  const today = "2026-11-27";

  it("opens her first Plan's classes with the Booking Window", () => {
    expect(bookingOpensOn("2026-12-07", 7, null, today)).toBe("2026-12-01");
  });

  it("does not take the Plan that starts later for one that books today", () => {
    const later = { startsOn: "2026-12-07", remainingClassAllowance: 8 };
    expect(bookingOpensOn("2026-12-07", 7, later, today)).toBe("2026-12-01");
  });

  it("is null while the Plan she has still has classes", () => {
    const active = { startsOn: "2026-11-01", remainingClassAllowance: 2 };
    expect(bookingOpensOn("2026-12-07", 7, active, today)).toBeNull();
    expect(bookingOpensOn("2026-12-07", 7, { ...active, remainingClassAllowance: 0 }, today)).toBe(
      "2026-12-01",
    );
  });
});
