import type { ClientSubscriptionDto, StudioRulesDto } from "@pilates/api-contracts";

import { firstBookingDay } from "./home-booking-day";

const rules = (bookingWindowDays: number) => ({ bookingWindowDays }) as StudioRulesDto;
const paused = (startsOn: string, endsOn: string, otherPauses?: unknown) =>
  ({
    freeze: { endsOn, id: "freeze-1", startsOn, state: "approved" },
    otherPauses,
    subscription: { endsOn: "2027-02-27" },
  }) as unknown as ClientSubscriptionDto;

describe("firstBookingDay", () => {
  const pause = paused("2026-11-27", "2026-12-20");

  it("is none while the pause covers every day she could book", () => {
    expect(firstBookingDay(pause, rules(7), "2026-11-27")).toBeNull();
    expect(firstBookingDay(pause, rules(7), "2026-12-14")).toBeNull();
  });

  it("is the day she is back once the window reaches it", () => {
    expect(firstBookingDay(pause, rules(7), "2026-12-15")).toBe("2026-12-21");
    expect(firstBookingDay(pause, rules(8), "2026-12-14")).toBe("2026-12-21");
  });

  it("is today before the pause starts and without one", () => {
    expect(firstBookingDay(pause, undefined, "2026-11-26")).toBe("2026-11-26");
    expect(firstBookingDay({} as ClientSubscriptionDto, rules(7), "2026-11-27")).toBe("2026-11-27");
  });

  it("counts two pauses in a row as one", () => {
    const two = paused("2026-11-27", "2026-12-20", [
      { endsOn: "2026-12-22", startsOn: "2026-12-21" },
    ]);
    expect(firstBookingDay(two, rules(8), "2026-12-15")).toBeNull();
    expect(firstBookingDay(two, rules(9), "2026-12-15")).toBe("2026-12-23");
  });
});
