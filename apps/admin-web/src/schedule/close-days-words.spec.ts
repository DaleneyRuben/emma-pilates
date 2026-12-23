import {
  closedDays,
  closedTitle,
  closedSummary,
  closingDays,
  effectLines,
  startsAddingDays,
} from "./close-days-words";

const nothing = { sessions: 0, bookings: 0, plans: 0, evaluations: 0 };

describe("the days closed", () => {
  it("counts both ends, and nothing while a date is missing or reversed", () => {
    expect(closedDays("2026-11-30", "2026-12-02")).toBe(3);
    expect(closedDays("2027-07-16", "2027-07-16")).toBe(1);
    expect(closedDays("2026-12-02", "2026-11-30")).toBeNull();
    expect(closedDays("", "2026-11-30")).toBeNull();
    expect(closedDays("30/11/20", "2026-11-30")).toBeNull();
  });

  it("names them", () => {
    expect(closedTitle("2026-11-30", "2026-12-02")).toBe(
      "Cerramos del lun 30 nov al mié 2 dic",
    );
    expect(closedTitle("2027-07-16", "2027-07-16")).toBe(
      "Cerramos el vie 16 jul",
    );
    expect(closingDays(3)).toBe("3 días");
    expect(closingDays(1)).toBe("1 día");
  });
});

describe("whether the plans gain the days, before anyone chooses", () => {
  it("adds them but for a holiday, or while another branch stays open", () => {
    expect(startsAddingDays("blockades", false)).toBe(true);
    expect(startsAddingDays("repairs", false)).toBe(true);
    expect(startsAddingDays("other", false)).toBe(true);
    expect(startsAddingDays("holiday", false)).toBe(false);
    expect(startsAddingDays("blockades", true)).toBe(false);
  });
});

describe("«Qué va a pasar»", () => {
  const texts = (
    effect: Parameters<typeof effectLines>[0],
    days: number,
    adds: boolean,
  ) => effectLines(effect, days, adds).map(({ title, note }) => [title, note]);

  it("says it as drawn when the plans gain the days", () => {
    expect(
      texts({ sessions: 11, bookings: 19, plans: 41, evaluations: 1 }, 3, true),
    ).toEqual([
      ["Se cancelan 11 clases", "19 reservas vuelven a su plan"],
      ["41 planes ganan 3 días", "El plan que sigue también se mueve"],
      ["Se cancela 1 evaluación de nutrición", "Puede elegir otro día"],
      ["Un solo aviso a cada clienta", "Después te decimos a quién escribirle"],
    ]);
  });

  it("says it as drawn when they do not", () => {
    expect(
      texts({ sessions: 4, bookings: 9, plans: 41, evaluations: 0 }, 1, false),
    ).toEqual([
      ["Se cancelan 4 clases", "9 reservas vuelven a su plan"],
      [
        "Un solo aviso a quien tenía reserva",
        "Después te decimos a quién escribirle",
      ],
    ]);
  });

  it("speaks of one and of several", () => {
    expect(
      texts({ sessions: 1, bookings: 1, plans: 1, evaluations: 2 }, 1, true),
    ).toEqual([
      ["Se cancela 1 clase", "1 reserva vuelve a su plan"],
      ["1 plan gana 1 día", "El plan que sigue también se mueve"],
      ["Se cancelan 2 evaluaciones de nutrición", "Pueden elegir otro día"],
      ["Un solo aviso a cada clienta", "Después te decimos a quién escribirle"],
    ]);
  });

  it("promises no notice when nobody is affected", () => {
    expect(texts({ ...nothing, sessions: 2 }, 1, false)).toEqual([
      ["Se cancelan 2 clases", "No tienen reservas"],
    ]);
    expect(texts(nothing, 1, true)).toEqual([]);
  });
});

describe("what was done", () => {
  it("names the classes and the plans", () => {
    expect(
      closedSummary({ ...nothing, sessions: 11, plans: 41 }, 3, true),
    ).toBe("Se cancelaron 11 clases y 41 planes ganaron 3 días.");
    expect(closedSummary({ ...nothing, sessions: 1, plans: 1 }, 1, true)).toBe(
      "Se canceló 1 clase y 1 plan ganó 1 día.",
    );
    expect(
      closedSummary({ ...nothing, sessions: 4, plans: 41 }, 1, false),
    ).toBe("Se cancelaron 4 clases.");
    expect(closedSummary({ ...nothing, plans: 41 }, 1, true)).toBe(
      "41 planes ganaron 1 día.",
    );
  });
});
