import { otherClassesCopy } from "./reschedule-copy";

// E7 (redesign-coverage, CP-B-64): the list's title names the booking's day,
// not always «hoy».
describe("otherClassesCopy", () => {
  it("says hoy for a booking today", () => {
    expect(otherClassesCopy("2026-11-27", "2026-11-27")).toEqual({
      empty: "No hay otras clases hoy",
      title: "Otras clases de hoy",
    });
  });

  // Round 2 (C06k): any other day is named with its month, «mañana» too.
  it("names tomorrow with its day and month", () => {
    expect(otherClassesCopy("2026-11-28", "2026-11-27")).toEqual({
      empty: "No hay otras clases el sáb 28 nov",
      title: "Otras clases del sáb 28 nov",
    });
  });

  it("names the day for a later booking", () => {
    expect(otherClassesCopy("2026-11-30", "2026-11-27")).toEqual({
      empty: "No hay otras clases el lun 30 nov",
      title: "Otras clases del lun 30 nov",
    });
  });
});
