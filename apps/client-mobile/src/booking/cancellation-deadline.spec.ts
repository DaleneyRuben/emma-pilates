import { freeCancellationLine } from "./cancellation-deadline";

// Kit C05: «Cancelas gratis hasta lun 30 · 06:30» — the class's start minus
// the studio's window, said with the short day.
describe("freeCancellationLine", () => {
  it("subtracts the window and names the short day and hour in La Paz", () => {
    // lun 30 nov 2026, 09:00 in La Paz is 13:00Z; a 2 h 30 window ends at 06:30.
    expect(freeCancellationLine("2026-11-30T13:00:00.000Z", 150)).toBe(
      "Cancelas gratis hasta lun 30 · 06:30",
    );
  });
});
