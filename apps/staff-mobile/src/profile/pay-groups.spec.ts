import type { PayStatementLineDto } from "@pilates/api-contracts";

import { colors, rosa } from "@pilates/mobile-core";

import { groupSummary, groupTitle, payGroups } from "./pay-groups";

const line = (kind: string, detail: string, amountCentavos: number) =>
  ({ kind, detail, amountCentavos }) as PayStatementLineDto;

// E2 B: the statement summed by concept, each with a quiet line.
describe("payGroups", () => {
  it("sums each concept in order with its count", () => {
    const groups = payGroups([
      line("commission", "Ana Rojas · Plan 30 días · 10 % de Bs 450", 4_500),
      line("minimum_not_met", "Mínimo no alcanzado", 2_500),
      line("class", "mar 3 nov · 10:00 · Norte · Reformer · 4 clientas", 6_500),
      line("minimum_not_met", "Mínimo no alcanzado", 2_500),
      line("commission", "Sara Paz · Plan 60 días · 10 % de Bs 749", 7_490),
    ]);

    expect(groups.map(({ label, note, centavos }) => ({ label, note, centavos }))).toEqual([
      { label: "Clases dictadas", note: "1 × Bs 65", centavos: 6_500 },
      { label: "Clases canceladas por pocas reservas", note: "2 × Bs 25", centavos: 5_000 },
      { label: "Comisiones de primer plan", note: "2 clientas nuevas", centavos: 11_990 },
    ]);
  });

  it("counts classes that pay different amounts, and keeps an unknown kind", () => {
    const groups = payGroups([
      line("class", "4 clientas", 6_500),
      line("class", "6 clientas, 2 extra", 8_100),
      line("holiday_bonus", "Feriado", 10_000),
    ]);

    expect(groups.map(({ key, note }) => ({ key, note }))).toEqual([
      { key: "class", note: "2 clases" },
      { key: "other", note: "Feriado" },
    ]);
  });

  it("names the Coordinator's base and bonus without repeating the label", () => {
    const groups = payGroups([
      line("base", "Base", 350_000),
      line("bonus", "Bono de renovación", 40_000),
    ]);

    expect(groups.map(({ label, note }) => ({ label, note }))).toEqual([
      { label: "Base", note: null },
      { label: "Bono", note: "Bono de renovación" },
    ]);
  });
});

// Owner, 2026-11-28: a Nutritionist's statement pays each Evaluation she held.
describe("payGroups for a Nutritionist", () => {
  it("sums her Evaluations as «Evaluaciones», times their pay", () => {
    const groups = payGroups([
      line("evaluation", "mar 3 nov · Carla Rivas", 5_000),
      line("evaluation", "mié 4 nov · Ana Paz · no vino", 5_000),
    ]);

    expect(
      groups.map(({ key, label, note, centavos }) => ({ key, label, note, centavos })),
    ).toEqual([{ key: "evaluation", label: "Evaluaciones", note: "2 × Bs 50", centavos: 10_000 }]);
    expect(groups[0] && groupSummary(groups[0])).toBe("2 evaluaciones × Bs 50 = Bs 100.");
  });

  it("says one Evaluation times its pay, not its detail", () => {
    const [group] = payGroups([line("evaluation", "mar 3 nov · Carla Rivas", 5_000)]);

    expect(group?.note).toBe("1 × Bs 50");
  });
});

// E-M06b: each concept's share of the bar and its dot in the board's rosa tone.
describe("payGroups fills", () => {
  it("draws each concept in its board tone", () => {
    const groups = payGroups([
      line("class", "a", 100),
      line("attendance_pending", "p", 0),
      line("attendance_in_review", "r", 0),
      line("nobody_attended", "n", 100),
      line("minimum_not_met", "b", 100),
      line("commission", "c", 100),
      line("base", "Base", 100),
      line("new_client", "d", 100),
      line("bonus", "e", 100),
      line("holiday_bonus", "f", 100),
    ]);

    expect(Object.fromEntries(groups.map(({ key, fill }) => [key, fill]))).toEqual({
      class: colors.medio,
      attendance_pending: "#A04640",
      attendance_in_review: rosa[400],
      nobody_attended: rosa[200],
      minimum_not_met: rosa[300],
      commission: colors.primary,
      base: rosa[200],
      new_client: colors.primary,
      bonus: rosa[400],
      other: rosa[300],
    });
  });
});

describe("groupSummary", () => {
  // E-M07a: an old month's cancelled classes say their count and sum, and no
  // longer why they pay (principle §5).
  it("counts cancelled classes and their sum", () => {
    const [group] = payGroups([
      line("minimum_not_met", "Mínimo no alcanzado", 2_500),
      line("minimum_not_met", "Mínimo no alcanzado", 2_500),
    ]);

    expect(group && groupSummary(group)).toBe("2 clases · Bs 50");
  });

  it("multiplies equal classes out", () => {
    const [group] = payGroups([line("class", "a", 6_500), line("class", "b", 6_500)]);

    expect(group && groupSummary(group)).toBe("2 clases × Bs 65 = Bs 130.");
  });

  // E-M07b: the commissions screen is «Comisiones», «De primer plan».
  it("names the commissions by what they pay for", () => {
    const [group] = payGroups([
      line("commission", "Carla Mendoza · Paquete de 4 clases · 10 % de Bs 289", 2_890),
      line("commission", "Natalia Cruz · Paquete de 8 clases · 10 % de Bs 476", 4_760),
    ]);

    expect(group && groupTitle(group)).toBe("Comisiones");
    expect(group && groupSummary(group)).toBe("De primer plan · Bs 76,50 en total.");
  });

  it("adds up classes that pay different amounts", () => {
    const [group] = payGroups([line("class", "a", 6_500), line("class", "b", 8_100)]);

    expect(group && groupSummary(group)).toBe("2 clases · Bs 146 en total.");
  });
});

const place = (day: string, time: string) => `${day} · ${time} · Achumani · Mat Pilates`;

// E-M12 (decision 1.4): the Trainer's new lines; a class cancelled for too
// few bookings at Bs 0 is gone (owner, resolved list), an old month's stays.
describe("payGroups with the attendance lines", () => {
  it("draws each new kind in its row, and drops Bs 0 cancellations", () => {
    const groups = payGroups([
      line("class", `${place("lun 23 nov", "08:00")} · 4 clientas`, 6_500),
      line("attendance_pending", `${place("lun 23 nov", "09:00")} · Falta tomar asistencia`, 0),
      line("attendance_pending", `${place("mar 24 nov", "09:00")} · Falta tomar asistencia`, 0),
      line("attendance_in_review", `${place("mar 24 nov", "10:00")} · En revisión`, 0),
      line("nobody_attended", `${place("lun 23 nov", "18:00")} · 50 % de Bs 65`, 3_250),
      line("minimum_not_met", place("mié 25 nov", "08:00"), 0),
    ]);

    expect(
      groups.map(({ key, label, note, centavos, amountShown }) => ({
        key,
        label,
        note,
        centavos,
        amountShown,
      })),
    ).toEqual([
      {
        key: "class",
        label: "Clases dictadas",
        note: "1 × Bs 65",
        centavos: 6_500,
        amountShown: true,
      },
      {
        key: "attendance_pending",
        label: "Falta tomar asistencia",
        note: "2 clases",
        centavos: 0,
        amountShown: true,
      },
      {
        key: "attendance_in_review",
        label: "En revisión",
        note: "1 clase",
        centavos: 0,
        amountShown: false,
      },
      {
        key: "nobody_attended",
        label: "Nadie asistió",
        note: "1 clase × 50 % de Bs 65",
        centavos: 3_250,
        amountShown: true,
      },
    ]);
  });
});
