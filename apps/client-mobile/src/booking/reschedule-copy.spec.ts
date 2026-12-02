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

  it("says mañana for a booking tomorrow", () => {
    expect(otherClassesCopy("2026-11-28", "2026-11-27")).toEqual({
      empty: "No hay otras clases mañana",
      title: "Otras clases de mañana",
    });
  });

  it("names the day for a later booking", () => {
    expect(otherClassesCopy("2026-11-30", "2026-11-27")).toEqual({
      empty: "No hay otras clases el lun 30",
      title: "Otras clases del lun 30",
    });
  });
});
