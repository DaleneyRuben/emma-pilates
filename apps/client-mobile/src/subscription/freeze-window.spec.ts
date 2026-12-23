import { freezeRefusal, freezeSummary, freezeWindow, movedNextPlan } from "./freeze-window";

// Walkthrough finding 51: the calendar refuses before sending what the
// backend refuses (booking ADR-0010, freeze.ts), and says why.
const term = {
  today: "2026-11-08",
  termStartsOn: "2026-11-02",
  termEndsOn: "2027-01-30",
};

describe("freezeWindow", () => {
  it("offers up to 15 days from today through the term end", () => {
    const window = freezeWindow(term);

    expect(window.available).toBe(true);
    expect(window.firstDay).toBe("2026-11-08");
    expect(window.lastDay).toBe("2027-01-30");
    expect(window.maxDays("2026-11-16")).toBe(15);
    expect(window.maxDays("2027-01-25")).toBe(6);
  });

  it("explains a past day, a day after the end and a 16th day", () => {
    const window = freezeWindow(term);

    expect(window.whyOff("2026-11-07", null)).toBe("Ese día ya pasó.");
    expect(window.whyOff("2027-01-31", null)).toBe(
      "Tu plan vence el sáb 30 ene: la pausa tiene que terminar ese día o antes.",
    );
    expect(window.whyOff("2026-12-01", "2026-11-16")).toBe(
      "Puedes pausar hasta 15 días: el último día posible es el lun 30 nov.",
    );
    expect(window.whyOff("2026-11-30", "2026-11-16")).toBeNull();
    // A day before the chosen start begins a new range.
    expect(window.whyOff("2026-11-10", "2026-11-16")).toBeNull();
  });
});

describe("freezeSummary", () => {
  it("names the range, the days and the moved end", () => {
    expect(freezeSummary("2027-01-30", "2026-11-16", "2026-11-22")).toEqual({
      range: "Del lun 16 al dom 22 nov",
      days: "7 días",
      frozenDays: 7,
      newEndsOn: "2027-02-06",
      newEnd: "sáb 6 feb",
      was: "antes, el sáb 30 ene",
    });
    expect(freezeSummary("2027-01-30", "2026-11-30", "2026-12-01").range).toBe(
      "Del lun 30 nov al mar 1 dic",
    );
    expect(freezeSummary("2027-01-30", "2026-11-16", "2026-11-16").days).toBe("1 día");
  });
});

describe("freezeRefusal", () => {
  it("names what failed once the plan is read again", () => {
    expect(freezeRefusal({ ...term, freezeState: "requested" }, "2026-11-16", "2026-11-22")).toBe(
      "Ya pediste una pausa para este plan.",
    );
    expect(
      freezeRefusal(
        { ...term, today: "2026-11-17", freezeState: null },
        "2026-11-16",
        "2026-11-22",
      ),
    ).toBe("Ese día ya pasó.");
    expect(freezeRefusal({ ...term, freezeState: null }, "2026-11-16", "2026-11-22")).toBeNull();
  });
});

// Follow-up 348: the next plan starts as many days later as the pause lasts.
describe("movedNextPlan", () => {
  it("moves the start by the paused days and keeps the date before", () => {
    expect(
      movedNextPlan({ queuedPlanStartsOn: "2027-02-25", freezeMovesNextPlan: true }, 7),
    ).toEqual({ startsOn: "2027-02-25", startsOnAfter: "2027-03-04" });
  });

  it("says nothing without a next plan, or when the server does not move it", () => {
    expect(movedNextPlan({}, 7)).toBeNull();
    expect(movedNextPlan({ queuedPlanStartsOn: "2027-02-25" }, 7)).toBeNull();
  });
});
