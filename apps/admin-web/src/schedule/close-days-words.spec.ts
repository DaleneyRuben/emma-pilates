import {
  closedDays,
  closedTitle,
  closedSummary,
  closingDays,
  effectLines,
  startsAddingDays,
} from "./close-days-words";

const nothing = {
  closedDays: 1,
  classes: 0,
  bookings: 0,
  evaluations: 0,
  daysToAdd: 1,
  plansGainingDays: 0,
};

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
    const alone = { anotherBranchOpen: false, daysToAdd: 3 };
    for (const reason of ["", "blockades", "repairs", "other"] as const) {
      expect(startsAddingDays(reason, alone)).toBe(true);
      expect(startsAddingDays(reason, null)).toBe(true);
    }
    expect(startsAddingDays("holiday", alone)).toBe(false);
    expect(
      startsAddingDays("blockades", { ...alone, anotherBranchOpen: true }),
    ).toBe(false);
    // An earlier closure gave them all.
    expect(startsAddingDays("blockades", { ...alone, daysToAdd: 0 })).toBe(
      false,
    );
  });
});

describe("«Qué va a pasar»", () => {
  const texts = (
    effect: Partial<Parameters<typeof effectLines>[0]>,
    days: number,
    adds: boolean,
  ) =>
    effectLines({ ...nothing, daysToAdd: days, ...effect }, adds).map(
      ({ title, note }) => [title, note],
    );

  it("says it as drawn when the plans gain the days", () => {
    expect(
      texts(
        { classes: 11, bookings: 19, plansGainingDays: 41, evaluations: 1 },
        3,
        true,
      ),
    ).toEqual([
      ["Se cancelan 11 clases", "19 reservas vuelven a su plan"],
      ["41 planes ganan 3 días", "El plan que sigue también se mueve"],
      ["Se cancela 1 evaluación de nutrición", "Puede elegir otro día"],
      ["Un solo aviso a cada clienta", "Después te decimos a quién escribirle"],
    ]);
  });

  it("says it as drawn when they do not", () => {
    expect(
      texts(
        { classes: 4, bookings: 9, plansGainingDays: 41, evaluations: 0 },
        1,
        false,
      ),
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
      texts(
        { classes: 1, bookings: 1, plansGainingDays: 1, evaluations: 2 },
        1,
        true,
      ),
    ).toEqual([
      ["Se cancela 1 clase", "1 reserva vuelve a su plan"],
      ["1 plan gana 1 día", "El plan que sigue también se mueve"],
      ["Se cancelan 2 evaluaciones de nutrición", "Pueden elegir otro día"],
      ["Un solo aviso a cada clienta", "Después te decimos a quién escribirle"],
    ]);
  });

  it("promises no notice when nobody is affected", () => {
    expect(texts({ ...nothing, classes: 2 }, 1, false)).toEqual([
      ["Se cancelan 2 clases", "No tienen reservas"],
    ]);
    expect(texts(nothing, 1, true)).toEqual([]);
  });
});

describe("what was done", () => {
  const done = (rest: Partial<Parameters<typeof closedSummary>[0]>) =>
    closedSummary({
      cancelledClasses: 0,
      cancelledEvaluations: 0,
      daysAdded: 0,
      plansGainingDays: 0,
      ...rest,
    });

  it("names the classes and the plans", () => {
    expect(
      done({ cancelledClasses: 11, plansGainingDays: 41, daysAdded: 3 }),
    ).toBe("Se cancelaron 11 clases y 41 planes ganaron 3 días.");
    expect(
      done({ cancelledClasses: 1, plansGainingDays: 1, daysAdded: 1 }),
    ).toBe("Se canceló 1 clase y 1 plan ganó 1 día.");
    expect(done({ cancelledClasses: 4, cancelledEvaluations: 1 })).toBe(
      "Se cancelaron 4 clases.",
    );
    expect(done({ plansGainingDays: 41, daysAdded: 1 })).toBe(
      "41 planes ganaron 1 día.",
    );
    expect(done({ cancelledEvaluations: 1 })).toBe(
      "Se canceló 1 evaluación de nutrición.",
    );
  });
});
