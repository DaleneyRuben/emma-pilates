import type { FreezeReviewDto } from "@pilates/api-contracts";

import {
  freezeDays,
  freezeDecidedDetail,
  freezeDecidedNotice,
  freezeDecision,
  freezePlanEndRow,
  freezeRequestLine,
  freezeRange,
} from "./freeze-format";

const base: FreezeReviewDto = {
  id: "freeze-1",
  clientName: "Lucía Fernández",
  clientPhoto: null,
  planName: "Trimestral 36 clases",
  startsOn: "2026-11-09",
  endsOn: "2026-11-15",
  reason: "Viaje",
  state: "requested",
  planEndsOn: "2027-02-05",
  planEndsOnAfter: "2027-02-12",
  decidedAt: null,
  decidedByName: null,
};

const approved: FreezeReviewDto = {
  ...base,
  state: "approved",
  decidedAt: "2026-11-08T14:15:00.000Z",
  decidedByName: "Paola Mendoza",
};

const refused: FreezeReviewDto = {
  ...approved,
  state: "refused",
  planEndsOnAfter: null,
};

describe("freeze format", () => {
  it("counts both frozen days", () => {
    expect(freezeDays("2026-11-09", "2026-11-15")).toBe("7 días");
    expect(freezeDays("2026-11-09", "2026-11-09")).toBe("1 día");
  });

  // FIX-090: the shared list dates, the month once when it stays the same.
  it("names the month once when the freeze stays in it", () => {
    expect(freezeRange("2026-11-09", "2026-11-15")).toBe("lun 9 al dom 15 nov");
    expect(freezeRange("2026-11-30", "2026-12-04")).toBe("lun 30 nov al vie 4 dic");
  });

  // E9 A: the plan end as a table row, the earlier end in brackets.
  it("shows where the plan end would move while requested", () => {
    expect(freezePlanEndRow(base)).toEqual({
      label: "Vencería",
      value: "vie 12 feb (antes vie 5 feb)",
    });
  });

  it("shows the new plan end once approved", () => {
    expect(freezePlanEndRow(approved)).toEqual({
      label: "Vence",
      value: "vie 12 feb (antes vie 5 feb)",
    });
  });

  it("keeps the plan end of a refused freeze", () => {
    expect(freezePlanEndRow(refused)).toEqual({ label: "Vence", value: "vie 5 feb" });
  });

  it("draws no plan end when an older API leaves it out", () => {
    const { planEndsOn: _before, planEndsOnAfter: _after, ...older } = base;
    expect(freezePlanEndRow(older)).toBeUndefined();
    expect(freezePlanEndRow({ ...base, planEndsOnAfter: undefined })).toEqual({
      label: "Vence",
      value: "vie 5 feb",
    });
  });

  it("says what she asks for, with the days counted", () => {
    expect(freezeRequestLine(base)).toBe("Pide pausar del lun 9 al dom 15 nov (7 días)");
    expect(freezeRequestLine(approved)).toBe("Pidió pausar del lun 9 al dom 15 nov (7 días)");
  });

  it("names who decided and when, in La Paz time", () => {
    expect(freezeDecision(approved)).toBe("Aprobada por Paola Mendoza el dom 8 nov a las 10:15");
    expect(freezeDecision(refused)).toBe("Rechazada por Paola Mendoza el dom 8 nov a las 10:15");
  });

  it("falls back when the decision details are missing", () => {
    expect(freezeDecision({ ...approved, decidedByName: null })).toBe(
      "Aprobada el dom 8 nov a las 10:15",
    );
    expect(freezeDecision({ ...refused, decidedAt: undefined, decidedByName: undefined })).toBe(
      "Rechazada",
    );
    expect(freezeDecision(base)).toBeUndefined();
  });

  it("sums up a decided freeze for its list row", () => {
    // Redesign round 2 (E-D07): «Aprobada · vence el …», without «ahora».
    expect(freezeDecidedDetail(approved)).toBe("Aprobada · vence el vie 12 feb");
    expect(freezeDecidedDetail({ ...approved, planEndsOnAfter: undefined })).toBe("Aprobada");
    expect(freezeDecidedDetail(refused)).toBe("Rechazada");
  });
});

// Redesign round 2 (E-D09b, E-D09b4): a freeze decided elsewhere while she
// looked at it says who decided it and on which day, plus the refusal's reason.
describe("the notice of a freeze already decided", () => {
  it("names the first name of who approved it and the day", () => {
    expect(freezeDecidedNotice({ ...approved, decidedByName: "Patricia Quispe" })).toEqual({
      line: "Aprobada por Patricia el 8 nov",
    });
  });

  it("adds the reason of a refusal", () => {
    expect(
      freezeDecidedNotice({
        ...refused,
        decidedByName: "Patricia Quispe",
        refusalReason: "el viaje es después de que vence su plan.",
      }),
    ).toEqual({
      line: "Rechazada por Patricia el 8 nov",
      reason: "Motivo: el viaje es después de que vence su plan.",
    });
  });

  it("names the Client for a withdrawal and drops what is missing", () => {
    expect(freezeDecidedNotice({ ...base, state: "withdrawn", decidedAt: null })).toEqual({
      line: "Retirada por la clienta",
    });
    expect(freezeDecidedNotice(base)).toBeUndefined();
  });
});

// Owner 2026-11-08: a request the Client withdrew stays in the history as
// «Retirada», by her, never as a refusal.
describe("a withdrawn freeze", () => {
  const withdrawn: FreezeReviewDto = {
    ...base,
    state: "withdrawn",
    planEndsOnAfter: null,
    decidedAt: "2026-11-08T14:15:00.000Z",
    decidedByName: "Lucía Fernández",
  };

  it("reads «Retirada por la clienta», with its day and time", () => {
    expect(freezeDecision(withdrawn)).toBe("Retirada por la clienta el dom 8 nov a las 10:15");
    expect(freezeDecidedDetail(withdrawn)).toBe("Retirada");
    expect(freezePlanEndRow(withdrawn)).toEqual({ label: "Vence", value: "vie 5 feb" });
  });

  // testing-guide Test 257: a health pause of the studio takes off the request she had made.
  it("reads «Retirada por el estudio» when it was not hers", () => {
    const byStudio = { ...withdrawn, decidedByName: "Carolina Rivas" };
    expect(freezeDecision(byStudio)).toBe("Retirada por el estudio el dom 8 nov a las 10:15");
    expect(freezeDecidedNotice(byStudio)).toEqual({ line: "Retirada por el estudio el 8 nov" });
    expect(freezeDecision({ ...withdrawn, decidedByName: null })).toMatch(
      /^Retirada por la clienta/,
    );
  });
});
