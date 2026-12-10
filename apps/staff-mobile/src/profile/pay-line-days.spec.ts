import type { PayStatementLineDto } from "@pilates/api-contracts";

import { linesByDay } from "./pay-line-days";

const line = (kind: string, detail: string, amountCentavos: number) =>
  ({ kind, detail, amountCentavos }) as PayStatementLineDto;

// E2 C: a group's detail by day.
describe("linesByDay", () => {
  it("groups class lines by their day with each day's count and sum", () => {
    const { days, undated } = linesByDay([
      line("minimum_not_met", "lun 2 nov · 08:00 · Achumani · Mat Pilates", 2_500),
      line("minimum_not_met", "lun 2 nov · 18:00 · Norte · Reformer", 2_500),
      line("class", "mié 4 nov · 07:00 · Norte · Reformer · 6 clientas, 2 extra", 8_100),
    ]);

    expect(undated).toEqual([]);
    expect(days).toEqual([
      {
        title: "lunes 2 nov",
        centavos: 5_000,
        lines: [
          {
            time: "08:00",
            classType: "Mat Pilates",
            branch: "Achumani",
            extra: null,
            tag: null,
            amountShown: true,
            amountCentavos: 2_500,
          },
          {
            time: "18:00",
            classType: "Reformer",
            branch: "Norte",
            extra: null,
            tag: null,
            amountShown: true,
            amountCentavos: 2_500,
          },
        ],
      },
      {
        title: "miércoles 4 nov",
        centavos: 8_100,
        lines: [
          {
            time: "07:00",
            classType: "Reformer",
            branch: "Norte",
            extra: "6 clientas, 2 extra",
            tag: null,
            amountShown: true,
            amountCentavos: 8_100,
          },
        ],
      },
    ]);
  });

  it("keeps a line that names no class undated, split at its first dot", () => {
    const { days, undated } = linesByDay([
      line("commission", "Ana Rojas · Plan 30 días · 10 % de Bs 450", 4_500),
      line("class", "3 clientas", 6_500),
    ]);

    expect(days).toEqual([]);
    expect(undated).toEqual([
      {
        title: "Ana Rojas",
        note: "Plan 30 días · 10 % de Bs 450",
        count: 1,
        unitCentavos: 4_500,
        amountCentavos: 4_500,
      },
      { title: "3 clientas", note: null, count: 1, unitCentavos: 6_500, amountCentavos: 6_500 },
    ]);
  });

  // Verification E2: a statement drafted before its lines named the class
  // listed 54 identical «Mínimo no alcanzado · Bs 25» rows. Identical undated
  // lines now stand as one row with their count and sum.
  // E-M07a: an old «Mínimo no alcanzado» line reads «Pocas reservas».
  it("joins identical undated lines into one with their count and sum", () => {
    const { undated } = linesByDay([
      ...Array.from({ length: 54 }, () => line("minimum_not_met", "Mínimo no alcanzado", 2_500)),
      line("minimum_not_met", "Mínimo no alcanzado", 3_000),
    ]);

    expect(undated).toEqual([
      {
        title: "Pocas reservas",
        note: null,
        count: 54,
        unitCentavos: 2_500,
        amountCentavos: 135_000,
      },
      {
        title: "Pocas reservas",
        note: null,
        count: 1,
        unitCentavos: 3_000,
        amountCentavos: 3_000,
      },
    ]);
  });

  // Two Clients with the same name and Plan are two commissions, not one
  // person twice: only identical class lines join.
  it("never joins identical commission lines", () => {
    const { undated } = linesByDay([
      line("commission", "Ana Rojas · Plan 30 días · 10 % de Bs 450", 4_500),
      line("commission", "Ana Rojas · Plan 30 días · 10 % de Bs 450", 4_500),
    ]);

    expect(undated.map((row) => row.count)).toEqual([1, 1]);
  });
});

// E-M12a: the attendance lines by day, each with its tag or its share.
describe("linesByDay with the attendance lines", () => {
  it("tags a class waiting or in review and shows no amount for it", () => {
    const { days } = linesByDay([
      line(
        "attendance_pending",
        "lun 23 nov · 08:00 · Achumani · Mat Pilates · Falta tomar asistencia",
        0,
      ),
      line("nobody_attended", "lun 23 nov · 18:00 · Achumani · Mat Pilates · 50 % de Bs 65", 3_250),
      line(
        "attendance_in_review",
        "mar 24 nov · 09:00 · Achumani · Reformer Pilates · En revisión",
        0,
      ),
    ]);

    expect(days).toEqual([
      {
        title: "lunes 23 nov",
        centavos: 3_250,
        lines: [
          {
            time: "08:00",
            classType: "Mat Pilates",
            branch: "Achumani",
            extra: null,
            tag: "pending",
            amountShown: false,
            amountCentavos: 0,
          },
          {
            time: "18:00",
            classType: "Mat Pilates",
            branch: "Achumani",
            extra: "nadie asistió · 50 %",
            tag: null,
            amountShown: true,
            amountCentavos: 3_250,
          },
        ],
      },
      {
        title: "martes 24 nov",
        centavos: 0,
        lines: [
          {
            time: "09:00",
            classType: "Reformer Pilates",
            branch: "Achumani",
            extra: null,
            tag: "review",
            amountShown: false,
            amountCentavos: 0,
          },
        ],
      },
    ]);
  });
});
