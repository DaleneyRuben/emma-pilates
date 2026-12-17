import type { PayStatementLineDto, StaffPayRowDto } from "@pilates/api-contracts";

import {
  moneyWithCents,
  paidOnLabel,
  salaryLineDetail,
  payEyebrow,
  salaryLinesNote,
  salaryLinesRow,
  salaryReason,
  salarySubtitle,
  shownSalaryLines,
} from "./salary-format";

const line = (kind: string, detail: string, amountCentavos: number) =>
  ({ kind, detail, amountCentavos }) as PayStatementLineDto;

const row = (
  role: StaffPayRowDto["role"],
  lines: PayStatementLineDto[],
  extra: Partial<StaffPayRowDto> = {},
): StaffPayRowDto =>
  ({
    statement: {
      id: "statement-1",
      staffMemberId: "staff-1",
      staffMemberName: "Sofía Mercado",
      month: "2026-11-01",
      periodStart: "2026-11-01",
      periodEnd: "2026-12-01",
      approvableOn: "2026-12-01",
      state: "draft",
      totalCentavos: lines.reduce((sum, item) => sum + item.amountCentavos, 0),
      salaryPaymentId: null,
      lines,
    },
    role,
    standing: "to_pay",
    paidOn: null,
    paidAmountCentavos: null,
    hasReceipt: false,
    payoutQr: "available",
    ...extra,
  }) as StaffPayRowDto;

const evaluations = [
  ...Array.from({ length: 8 }, (_, index) =>
    line("evaluation", `mar ${index + 3} nov · Carla`, 5_000),
  ),
  line("evaluation", "jue 12 nov · Ana Paz · no vino", 5_000),
];

// E-D31–E-D33: what the Administrator reads of each person's month.
describe("salary format", () => {
  it("says why each role is owed what it is (E-D32)", () => {
    expect(salaryReason(row("nutritionist", evaluations))).toBe("9 evaluaciones × Bs 50");
    expect(salaryReason(row("assistant", [line("base", "Sueldo mensual", 280_000)]))).toBe(
      "Sueldo mensual de noviembre",
    );
    expect(
      salaryReason(
        row("coordinator", [
          line("base", "Base", 350_000),
          ...Array.from({ length: 6 }, () => line("new_client", "Clienta", 5_000)),
          line("bonus", "Bono de renovación", 40_000),
        ]),
      ),
    ).toBe("Base Bs 3.500, 6 clientas nuevas y bono");
    expect(
      salaryReason(
        row("trainer", [
          line("class", "a", 6_500),
          line("class", "b", 8_100),
          line("minimum_not_met", "c", 2_500),
          line("commission", "d", 4_500),
        ]),
      ),
    ).toBe("3 clases y 1 comisión");
    // S12: a class nobody attended is a class; a Bs 0 cancellation is not shown at all.
    expect(
      salaryReason(
        row("trainer", [
          line("class", "a", 6_500),
          line("nobody_attended", "b", 3_250),
          line("minimum_not_met", "c", 0),
          line("attendance_pending", "d", 0),
        ]),
      ),
    ).toBe("3 clases");
    // AFT-027 (E-D32p, E-D32r): classes all at one rate say it.
    expect(
      salaryReason(row("trainer", [line("class", "a", 6_500), line("class", "b", 6_500)])),
    ).toBe("2 clases × Bs 65");
  });

  // AFT-027 (E-D32p, E-D32r, E-D32q): the role and the period over her name;
  // an Evaluation's payment names its day.
  it("names what the payment is for over her name", () => {
    const labelled = (
      role: StaffPayRowDto["role"],
      periodLabel: string,
      periodStart = "2026-12-07",
    ) =>
      row(role, [], {
        statement: { ...row(role, []).statement, periodLabel, periodStart, evaluationId: null },
      });
    expect(payEyebrow(labelled("trainer", "Semana 7–13 dic"))).toBe(
      "Instructora · semana 7–13 dic",
    );
    expect(payEyebrow(labelled("trainer", "Miércoles 16 dic"))).toBe(
      "Instructora · miércoles 16 dic",
    );
    expect(payEyebrow(labelled("assistant", "Diciembre"))).toBe("Asistente · diciembre");
    expect(
      payEyebrow(
        row("nutritionist", [], {
          statement: {
            ...row("nutritionist", []).statement,
            periodLabel: "Evaluación · Mariana Peña",
            periodStart: "2026-12-16",
            evaluationId: "evaluation-1",
          },
        }),
      ),
    ).toBe("Evaluación del mié 16 dic");
  });

  it("opens one Evaluation by its Client (E-D32q)", () => {
    expect(
      salaryLinesRow(
        row("nutritionist", [line("evaluation", "mié 16 dic · Mariana Peña · sin marcar", 5_000)], {
          statement: {
            ...row("nutritionist", []).statement,
            evaluationId: "evaluation-1",
            lines: [line("evaluation", "mié 16 dic · Mariana Peña · sin marcar", 5_000)],
          },
        }),
      ),
    ).toEqual({ label: "Evaluación", value: "Mariana Peña · sin marcar" });
  });

  it("says every Evaluation is paid apart, whatever its mark (E-D35q)", () => {
    const evaluation = row("nutritionist", [], {
      statement: { ...row("nutritionist", []).statement, evaluationId: "evaluation-1" },
    });
    expect(salaryLinesNote(evaluation)).toBe(
      "Cada evaluación se paga por separado, apenas se hace: con «Asistió», «Faltó» o sin marcar.",
    );
    expect(salaryLinesNote(row("trainer", []))).toBeNull();
  });

  it("counts the lines each role can open, and none for the Assistant", () => {
    expect(salaryLinesRow(row("nutritionist", evaluations))).toEqual({
      label: "Evaluaciones",
      value: "8 hechas · 1 faltó",
    });
    expect(
      salaryLinesRow(
        row("nutritionist", [...evaluations, line("evaluation", "x · no vino", 5_000)]),
      ),
    ).toEqual({ label: "Evaluaciones", value: "8 hechas · 2 faltaron" });
    expect(salaryLinesRow(row("nutritionist", evaluations.slice(0, 2)))).toEqual({
      label: "Evaluaciones",
      value: "2 hechas",
    });
    expect(
      salaryLinesRow(
        row("trainer", [line("class", "a", 6_500), line("minimum_not_met", "c", 2_500)]),
      ),
    ).toEqual({ label: "Clases", value: "1 dictada · 1 cancelada" });
    // E-D32b (S12): «10 dictadas · 1 a mitad · 2 canceladas».
    expect(
      salaryLinesRow(
        row("trainer", [
          ...Array.from({ length: 10 }, () => line("class", "a", 6_500)),
          line("nobody_attended", "b", 3_250),
          line("minimum_not_met", "c", 2_500),
          line("minimum_not_met", "d", 2_500),
          line("minimum_not_met", "e", 0),
        ]),
      ),
    ).toEqual({ label: "Clases", value: "10 dictadas · 1 a mitad · 2 canceladas" });
    expect(
      salaryLinesRow(
        row("trainer", [
          line("class", "a", 6_500),
          line("attendance_pending", "b", 0),
          line("attendance_pending", "c", 0),
          line("attendance_in_review", "d", 0),
        ]),
      ),
    ).toEqual({ label: "Clases", value: "1 dictada · 2 sin asistencia · 1 en revisión" });
    expect(
      salaryLinesRow(
        row("coordinator", [line("base", "Base", 350_000), line("new_client", "x", 5_000)]),
      ),
    ).toEqual({ label: "Clientas nuevas", value: "1" });
    expect(salaryLinesRow(row("assistant", [line("base", "Sueldo mensual", 280_000)]))).toBeNull();
  });

  // E-D35 (S12): «faltó», and no Bs 0 cancellation among her lines.
  it("words the lines as the detail screen lists them", () => {
    expect(salaryLineDetail(line("evaluation", "jue 12 nov · Ana Paz · no vino", 5_000))).toBe(
      "jue 12 nov · Ana Paz · faltó",
    );
    expect(salaryLineDetail(line("evaluation", "mar 3 nov · Carla", 5_000))).toBe(
      "mar 3 nov · Carla",
    );
    const kept = line("minimum_not_met", "jue 5 nov · 08:00", 2_500);
    expect(
      shownSalaryLines(
        row("trainer", [line("class", "a", 6_500), kept, line("minimum_not_met", "b", 0)]),
      ).map((item) => item.detail),
    ).toEqual(["a", "jue 5 nov · 08:00"]);
  });

  // AFT-027 (E-D31p): each row names its period, then why it waits or when
  // it was paid.
  it("subtitles each row by its period and standing (E-D31p)", () => {
    const today = "2026-12-17";
    const labelled = (label: string, extra: Partial<StaffPayRowDto> = {}) =>
      row("trainer", [], {
        ...extra,
        statement: {
          ...row("trainer", []).statement,
          periodLabel: label,
          approvableOn: "2026-12-18",
          ...extra.statement,
        },
      });
    expect(salarySubtitle(labelled("Miércoles 16 dic"), today)).toEqual({
      text: "Miércoles 16 dic",
    });
    expect(salarySubtitle(labelled("Semana 7–13 dic", { payoutQr: "flagged" }), today)).toEqual({
      text: "Semana 7–13 dic · QR con problema",
      icon: "alert",
      strong: true,
    });
    expect(salarySubtitle(labelled("Jueves 17 dic", { standing: "later" }), today)).toEqual({
      text: "Jueves 17 dic · desde el 18 dic",
      icon: "clock",
    });
    expect(
      salarySubtitle(
        row("trainer", [line("attendance_pending", "vie 4 dic · 19:00", 0)], {
          standing: "later",
          statement: {
            ...row("trainer", [line("attendance_pending", "vie 4 dic · 19:00", 0)]).statement,
            periodLabel: "1–15 dic",
          },
        }),
        today,
      ),
    ).toEqual({ text: "1–15 dic · falta 1 asistencia", icon: "clock" });
    // Final round 2, finding 4: a class in review is not a missing Attendance;
    // the phone says what the web says («Asistencia en revisión»).
    const inReview = (lines: ReturnType<typeof line>[]) =>
      salarySubtitle(
        row("trainer", lines, {
          standing: "later",
          statement: { ...row("trainer", lines).statement, periodLabel: "Semana 7–13 dic" },
        }),
        today,
      );
    expect(inReview([line("attendance_in_review", "mar 8 dic · 19:00", 0)])).toEqual({
      text: "Semana 7–13 dic · asistencia en revisión",
      icon: "clock",
    });
    expect(
      inReview([
        line("attendance_pending", "lun 7 dic · 08:00", 0),
        line("attendance_in_review", "mar 8 dic · 19:00", 0),
      ]),
    ).toEqual({ text: "Semana 7–13 dic · falta 1 asistencia", icon: "clock" });
    expect(
      salarySubtitle(labelled("Martes 15 dic", { standing: "paid", paidOn: "2026-12-16" }), today),
    ).toEqual({ text: "Martes 15 dic · pagado el 16 dic", icon: "check" });
    expect(
      salarySubtitle(labelled("Evaluación · Sofía", { standing: "paid", paidOn: today }), today),
    ).toEqual({ text: "Evaluación de Sofía · pagado hoy", icon: "check" });
  });

  it("writes the day paid and the amount as the pay screen shows them (E-D32)", () => {
    expect(paidOnLabel("2026-11-28", "2026-11-28")).toBe("Hoy, sáb 28 nov");
    expect(paidOnLabel("2026-11-27", "2026-11-28")).toBe("Ayer, vie 27 nov");
    expect(paidOnLabel("2026-11-25", "2026-11-28")).toBe("Mié 25 nov");
    expect(moneyWithCents(45_000)).toBe("Bs 450,00");
    expect(moneyWithCents(302_490)).toBe("Bs 3.024,90");
  });
});
