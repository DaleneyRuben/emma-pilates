import { renewalStartsOn, startDateOptions } from "./start-date-options";

describe("start date options", () => {
  const today = "2026-10-23";

  it("offers today through the limit, with Hoy first", () => {
    const options = startDateOptions({
      today,
      startDateLimitDays: 14,
      openingDate: null,
    });

    expect(options).toHaveLength(15);
    expect(options[0]).toMatchObject({ date: today, weekday: "Hoy" });
    expect(options[1]?.date).toBe("2026-10-24");
    expect(options.at(-1)?.date).toBe("2026-11-06");
  });

  // Owner, 2026-12-23 (ADR-0018): neither «Hoy» nor a day before the opening.
  it("starts on the opening day while it is ahead, with the limit counted from it", () => {
    const options = startDateOptions({
      today,
      startDateLimitDays: 14,
      openingDate: "2026-10-30",
    });

    expect(options).toHaveLength(15);
    expect(options[0]).toMatchObject({ date: "2026-10-30", weekday: "" });
    expect(options.at(-1)?.date).toBe("2026-11-13");
    expect(options.some(({ weekday }) => weekday === "Hoy")).toBe(false);
  });

  it("is today's strip again on the opening day", () => {
    const options = startDateOptions({ today, startDateLimitDays: 14, openingDate: today });

    expect(options[0]).toMatchObject({ date: today, weekday: "Hoy" });
    expect(options.at(-1)?.date).toBe("2026-11-06");
  });

  it("starts a renewal with classes left the day after the current plan ends", () => {
    expect(renewalStartsOn("2026-10-26")).toBe("2026-10-27");
  });
});
