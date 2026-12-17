import type { OwnSalaryPaymentDto, PayStatementDto } from "@pilates/api-contracts";

import { historyEntries } from "./pay-history-entries";
import { paySummary, statementStatus, statusLine } from "./pay-ledger";
import { periodKind } from "./pay-period-heading";

const today = "2026-12-17";

const statement = (
  id: string,
  from: string,
  until: string,
  extra: Partial<PayStatementDto> = {},
): PayStatementDto => ({
  id,
  staffMemberId: "staff-1",
  staffMemberName: "Daniela Ortiz",
  month: `${from.slice(0, 7)}-01`,
  periodStart: from,
  periodEnd: until,
  approvableOn: until,
  state: "draft",
  totalCentavos: 39_000,
  salaryPaymentId: null,
  lines: Array.from({ length: 6 }, () => ({
    kind: "class" as const,
    detail: "lun 14 dic · 10:00 · Centro · Reformer · 3 alumnas",
    amountCentavos: 6_500,
  })),
  ...extra,
});

const payment = (id: string, paidOn: string, amountCentavos: number): OwnSalaryPaymentDto => ({
  id,
  amountCentavos,
  paidOn,
  receiptUrl: null,
});

// AFT-027 (E-M01p, E-M01r, E-M01q, E-M03p): Mis pagos by her own periods.
describe("Mis pagos by pay period", () => {
  it("tells each period's kind from its dates", () => {
    expect(periodKind(statement("a", "2026-12-17", "2026-12-18"))).toBe("day");
    expect(periodKind(statement("a", "2026-12-14", "2026-12-21"))).toBe("week");
    expect(periodKind(statement("a", "2026-12-01", "2026-12-16"))).toBe("half");
    expect(periodKind(statement("a", "2026-12-16", "2027-01-01"))).toBe("half");
    expect(periodKind(statement("a", "2026-12-01", "2027-01-01"))).toBe("month");
    expect(periodKind(statement("a", "2026-12-01", "2026-12-07"))).toBe("short");
    expect(
      periodKind(statement("a", "2026-12-16", "2026-12-17", { evaluationId: "evaluation-1" })),
    ).toBe("evaluation");
  });

  it("leads with this week, still running (E-M01p)", () => {
    const week = statement("week", "2026-12-14", "2026-12-21", {
      periodLabel: "Semana 14–20 dic",
    });
    const review = statement("review", "2026-12-07", "2026-12-14", {
      periodLabel: "Semana 7–13 dic",
      totalCentavos: 65_000,
    });
    expect(paySummary([week, review], [], today)).toMatchObject({
      eyebrow: "Tu pago de esta semana",
      centavos: 39_000,
      note: "Semana 14–20 dic · 6 clases dictadas · puede cambiar",
      statementId: "week",
    });
    expect(statusLine(statementStatus(week, [], today), { kind: "week" })).toBe("En curso");
    expect(statusLine(statementStatus(review, [], today), { kind: "week" })).toBe("En revisión");
  });

  it("leads with today for a daily Trainer (E-M01r)", () => {
    const day = statement("day", "2026-12-17", "2026-12-18", {
      periodLabel: "Jueves 17 dic",
      totalCentavos: 6_500,
      lines: [{ kind: "class", detail: "jue 17 dic", amountCentavos: 6_500 }],
    });
    expect(paySummary([day], [], today)).toMatchObject({
      eyebrow: "Tu pago de hoy",
      note: "Jueves 17 dic · 1 clase dictada · puede cambiar",
    });
  });

  it("leads with a closed quincena a missing Attendance holds (E-M01q)", () => {
    const held = statement("held", "2026-12-01", "2026-12-16", {
      periodLabel: "1–15 dic",
      totalCentavos: 123_500,
      lines: Array.from({ length: 19 }, () => ({
        kind: "class" as const,
        detail: "x",
        amountCentavos: 6_500,
      })),
      classesWithoutAttendance: 1,
      missingAttendance: [{ day: "mar 15 dic", time: "19:00", classType: "Reformer" }],
    });
    const running = statement("running", "2026-12-16", "2027-01-01", {
      periodLabel: "16–31 dic",
      totalCentavos: 13_000,
    });
    const status = statementStatus(held, [], today);
    expect(status.kind).toBe("blocked");
    expect(statusLine(status, { kind: "half" })).toBe("Falta 1 asistencia");
    expect(statusLine(statementStatus(running, [], today), { kind: "half" })).toBe("En curso");
    expect(paySummary([running, held], [], today)).toMatchObject({
      eyebrow: "Tu pago del 1 al 15 dic",
      centavos: 123_500,
      note: "Quincena cerrada · 19 clases dictadas",
      blocked: {
        text: "Falta guardar la asistencia de Reformer del mar 15 dic, 19:00. Tu quincena se revisa cuando la guardes.",
      },
      statementId: "held",
    });
  });

  it("keeps a month as it was (E-M02p)", () => {
    const december = statement("december", "2026-12-01", "2027-01-01", {
      periodLabel: "Diciembre",
      lines: [{ kind: "base", detail: "Base", amountCentavos: 350_000 }],
    });
    expect(statusLine(statementStatus(december, [], today), { kind: "month" })).toBe(
      "Mes en curso · puede cambiar",
    );
    expect(paySummary([december], [], today)).toMatchObject({
      eyebrow: "Tu pago de diciembre",
      note: "Mes en curso · puede cambiar",
    });
  });

  describe("a Nutritionist's Evaluations (E-M03p)", () => {
    const evaluation = (
      id: string,
      day: string,
      until: string,
      client: string,
      paidOn: string | null = null,
    ) =>
      statement(id, day, until, {
        evaluationId: `evaluation-${id}`,
        periodLabel: `Evaluación · ${client}`,
        approvableOn: day,
        totalCentavos: 5_000,
        state: paidOn === null ? "draft" : "approved",
        salaryPaymentId: paidOn === null ? null : `payment-${id}`,
        lines: [{ kind: "evaluation", detail: `x · ${client}`, amountCentavos: 5_000 }],
      });
    const statements = [
      evaluation("valeria", "2026-12-16", "2026-12-17", "Valeria Quiroga"),
      evaluation("mariana", "2026-12-16", "2026-12-17", "Mariana Peña"),
      evaluation("sofia", "2026-12-15", "2026-12-16", "Sofía Guzmán", "2026-12-15"),
      evaluation("ana", "2026-12-11", "2026-12-12", "Ana Paz", "2026-12-11"),
      evaluation("bea", "2026-12-07", "2026-12-08", "Bea Luna", "2026-12-07"),
      statement("november", "2026-11-01", "2026-12-01", {
        periodLabel: "Noviembre",
        state: "approved",
        salaryPaymentId: "payment-november",
        totalCentavos: 70_000,
        lines: [{ kind: "evaluation", detail: "x", amountCentavos: 70_000 }],
      }),
    ];
    const payments = [
      payment("payment-sofia", "2026-12-15", 5_000),
      payment("payment-ana", "2026-12-11", 5_000),
      payment("payment-bea", "2026-12-07", 5_000),
      payment("payment-november", "2026-12-03", 70_000),
    ];

    it("sums what she has to collect", () => {
      expect(paySummary(statements, payments, today)).toMatchObject({
        eyebrow: "Por cobrar",
        centavos: 10_000,
        note: "2 evaluaciones · cada una se paga aparte",
        statementId: null,
      });
    });

    it("lists this week's Evaluations one by one and earlier paid weeks together", () => {
      expect(
        historyEntries(statements, payments, today).map((entry) => [
          entry.title,
          entry.line,
          entry.centavos,
        ]),
      ).toEqual([
        ["Evaluación · mié 16 dic", "Valeria Quiroga · por cobrar", 5_000],
        ["Evaluación · mié 16 dic", "Mariana Peña · por cobrar", 5_000],
        ["Evaluación · mar 15 dic", "Sofía Guzmán · pagado el mar 15 dic", 5_000],
        ["7–11 dic", "2 evaluaciones · cada una pagada aparte", 10_000],
        ["Noviembre 2026", "Por mes, antes del cambio · pagado el jue 3 dic", 70_000],
      ]);
    });
  });

  it("titles a Trainer's periods by their label and a month by its name and year", () => {
    const rows = historyEntries(
      [
        statement("week", "2026-12-14", "2026-12-21", { periodLabel: "Semana 14–20 dic" }),
        statement("short", "2026-12-01", "2026-12-07", {
          periodLabel: "1–6 dic",
          state: "approved",
          salaryPaymentId: "payment-short",
        }),
        statement("november", "2026-11-01", "2026-12-01", { periodLabel: "Noviembre" }),
      ],
      [payment("payment-short", "2026-12-07", 39_000)],
      today,
    );
    expect(rows.map((entry) => [entry.title, entry.line])).toEqual([
      ["Semana 14–20 dic", "En curso"],
      ["1–6 dic", "Pagado el lun 7 dic"],
      ["Noviembre 2026", "En revisión"],
    ]);
  });
});
