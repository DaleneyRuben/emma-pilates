import { firstClassMessage } from "@pilates/api-contracts";

const now = new Date("2026-11-27T14:00:00.000Z");
const missed = {
  name: "Abril Salinas",
  attended: false,
  origin: "guest",
  startsAt: "2026-11-26T14:00:00.000Z",
} as const;

describe("what the team writes after a first class", () => {
  it("offers a new time to who missed it, a guest or not", () => {
    const text =
      "Hola, Abril. Te esperamos ayer en tu primera clase. ¿Te ayudo a elegir otro horario?";

    expect(firstClassMessage(missed, now)).toBe(text);
    expect(firstClassMessage({ ...missed, origin: "single_class" }, now)).toBe(
      text,
    );
  });

  it.each([
    ["2026-11-27T12:00:00.000Z", "hoy"],
    ["2026-11-24T14:00:00.000Z", "el mar 24 nov"],
  ])("says the day of the class missed on %s", (startsAt, day) => {
    expect(firstClassMessage({ ...missed, startsAt }, now)).toContain(
      `Te esperamos ${day} en tu primera clase.`,
    );
  });

  it("only asks a guest how it felt", () => {
    expect(
      firstClassMessage(
        { ...missed, name: "Camila Soto", attended: true },
        now,
      ),
    ).toBe(
      "Hola, Camila. ¿Cómo te sentiste en tu primera clase? Si quieres volver, te ayudo a elegir horario.",
    );
  });

  it("offers the plans to who paid for one class", () => {
    expect(
      firstClassMessage(
        {
          ...missed,
          name: "Noelia Franco",
          attended: true,
          origin: "single_class",
        },
        now,
      ),
    ).toBe(
      "Hola, Noelia. ¿Cómo te sentiste en tu primera clase? Si quieres seguir, te cuento los planes.",
    );
  });
});
