import { freeCancellationLine } from "./cancellation-deadline";

// Kit C05: «Cancelas gratis hasta lun 30 · 06:30» — the class's start minus
// the studio's window, said with the short day.
describe("freeCancellationLine", () => {
  it("subtracts the window and names the short day and hour in La Paz", () => {
    // lun 30 nov 2026, 09:00 in La Paz is 13:00Z; a 2 h 30 window ends at 06:30.
    expect(freeCancellationLine("2026-11-30T13:00:00.000Z", 150, "2026-11-27")).toBe(
      "Cancelas gratis hasta lun 30 · 06:30",
    );
  });

  // Audit CD-14 (C05j): the line says «hoy» or «mañana» as the eyebrow does.
  it("says mañana or hoy when the deadline falls on those days", () => {
    expect(freeCancellationLine("2026-11-28T17:00:00.000Z", 150, "2026-11-27")).toBe(
      "Cancelas gratis hasta mañana · 10:30",
    );
    expect(freeCancellationLine("2026-11-28T17:00:00.000Z", 150, "2026-11-28")).toBe(
      "Cancelas gratis hasta hoy · 10:30",
    );
  });
});
