import { planReturnLine } from "./cancellation-deadline";

// Kit C05, M12 (ADR-0016): «Cancela y vuelve a tu plan hasta lun 30 · 06:30»,
// the class's start minus the studio's window, said with the short day.
describe("planReturnLine", () => {
  it("subtracts the window and names the short day and hour in La Paz", () => {
    // lun 30 nov 2026, 09:00 in La Paz is 13:00Z; a 2 h 30 window ends at 06:30.
    expect(planReturnLine("2026-11-30T13:00:00.000Z", 150, "2026-11-27")).toBe(
      "Cancela y vuelve a tu plan hasta lun 30 · 06:30",
    );
  });

  // Audit CD-14 (C05j): the line says «hoy» or «mañana» as the eyebrow does.
  it("says mañana or hoy when the deadline falls on those days", () => {
    expect(planReturnLine("2026-11-28T17:00:00.000Z", 150, "2026-11-27")).toBe(
      "Cancela y vuelve a tu plan hasta mañana · 10:30",
    );
    expect(planReturnLine("2026-11-28T17:00:00.000Z", 150, "2026-11-28")).toBe(
      "Cancela y vuelve a tu plan hasta hoy · 10:30",
    );
  });
});
