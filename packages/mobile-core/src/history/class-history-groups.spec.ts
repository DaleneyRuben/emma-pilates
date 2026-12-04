import {
  classCountLabel,
  monthCountLabel,
  groupClassHistoryByMonth,
  summarizeClassHistory,
} from "./class-history-groups";

const entry = (bookingId: string, startsAt: string) => ({
  bookingId,
  sessionId: `session-${bookingId}`,
  classTypeName: "Reformer Pilates",
  trainerName: "Emma Vargas",
  trainerPhoto: null,
  branchName: "Centro",
  startsAt,
  endsAt: startsAt,
  outcome: "attended" as "attended" | "absent",
});
const absent = (bookingId: string, startsAt: string) => ({
  ...entry(bookingId, startsAt),
  outcome: "absent" as const,
});

// MOB-040: 07 and S22 group the attended classes by month, head each group
// with its count, and open with «N clases desde <mes>».
describe("class history groups", () => {
  it("groups the newest-first entries by month, keeping their order", () => {
    const groups = groupClassHistoryByMonth([
      entry("3", "2026-09-05T13:00:00.000Z"),
      entry("2", "2026-08-26T11:00:00.000Z"),
      entry("1", "2026-08-19T11:00:00.000Z"),
    ]);

    expect(groups.map((group) => [group.heading, group.entries.map((e) => e.bookingId)])).toEqual([
      ["Septiembre 2026", ["3"]],
      ["Agosto 2026", ["2", "1"]],
    ]);
  });

  it("counts classes in Spanish, singular and plural", () => {
    expect(classCountLabel(1)).toBe("1 clase");
    expect(classCountLabel(6)).toBe("6 clases");
  });

  it("summarizes the history since the oldest month", () => {
    expect(
      summarizeClassHistory([
        entry("3", "2026-09-05T13:00:00.000Z"),
        entry("2", "2026-08-26T11:00:00.000Z"),
        entry("1", "2026-08-19T11:00:00.000Z"),
      ]),
    ).toBe("3 clases desde agosto");
    expect(summarizeClassHistory([entry("1", "2026-08-19T11:00:00.000Z")])).toBe(
      "1 clase desde agosto",
    );
  });

  it("names the year when the oldest class is in an earlier one", () => {
    expect(
      summarizeClassHistory([
        entry("2", "2026-01-05T13:00:00.000Z"),
        entry("1", "2025-11-19T11:00:00.000Z"),
      ]),
    ).toBe("2 clases desde noviembre de 2025");
  });

  // Item 11 (owner, option A): a month counts its no-shows apart, «2 clases · 1 falta».
  it("counts a month's no-shows apart from its classes", () => {
    const a = entry("a", "2026-11-25T13:00:00.000Z");
    const b = entry("b", "2026-11-23T13:00:00.000Z");
    const x = absent("x", "2026-11-20T13:00:00.000Z");
    const y = absent("y", "2026-11-18T13:00:00.000Z");

    expect(monthCountLabel([a, b, x])).toBe("2 clases · 1 falta");
    expect(monthCountLabel([a, x, y])).toBe("1 clase · 2 faltas");
    expect(monthCountLabel([a, b])).toBe("2 clases");
    expect(monthCountLabel([x])).toBe("1 falta");
    expect(monthCountLabel([x, y])).toBe("2 faltas");
  });

  it("counts only the attended classes on the hero", () => {
    expect(
      summarizeClassHistory([
        absent("3", "2026-11-20T13:00:00.000Z"),
        entry("2", "2026-10-26T11:00:00.000Z"),
        entry("1", "2026-09-19T11:00:00.000Z"),
        absent("0", "2026-08-19T11:00:00.000Z"),
      ]),
    ).toBe("2 clases desde septiembre");
    expect(summarizeClassHistory([absent("0", "2026-08-19T11:00:00.000Z")])).toBe("0 clases");
  });
});
