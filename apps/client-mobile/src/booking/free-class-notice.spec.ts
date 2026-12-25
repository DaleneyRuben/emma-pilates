import { classesLeftNote, usedFreeClass } from "./free-class-notice";

// Round 2 (C05g, C05j): Mis reservas' «Reserva confirmada» notes are short.
describe("booking confirmed notes", () => {
  it("says how many classes are left, without «en tu plan»", () => {
    expect(classesLeftNote(34)).toBe("Te quedan 34 clases");
    expect(classesLeftNote(1)).toBe("Te queda 1 clase");
    expect(classesLeftNote(0)).toBe("Te quedan 0 clases");
  });

  it("says the guest pass was used, in one sentence and never «gratis»", () => {
    expect(usedFreeClass()).toBe("Usaste tu clase de invitada.");
  });
});
